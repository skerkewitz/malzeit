// The rows of the inspector (inspector spec, "One row for each property"): which there are for a selection or a tool, in
// what order, and what each says. Everything here is worked out from the style and the objects as they show now, so that the
// rows follow a drag, a preview and the others in the room. StyleRows.svelte draws them and has the popup of each.
import { areaOf, connectorTextSize, cornersOf, DEFAULT_TEXT_SIZE, directionOf, EDGE_COLOR, endOf, endsOf, entryOf, gradientOf, isArcLine, isThin, kindOfShadow, outlineOf, secondOf, shadowLookOf, showsEnds, smoothness, startOf, wrapsCode, type BoardObject, type DashStyle, type HeadShape, type ShapeObject } from "../engine";
import type { Choice } from "./choice";
import type { IconName } from "./icons";
import type { StyleChoice } from "./styleChoice";
import { ENDS, FONTS, headIcon, isColor, kindIcon, KINDS, ROUTE_CHOICES, routeIcon, SHADOW_CHOICES, shownSize, STARTS, swatchOf, SYSTEM_FONT, WEIGHTS, type FontChoice } from "./styleLists";

export type RowId = "fill" | "line" | "text" | "paper" | "shape" | "corners" | "arc" | "stroke" | "shadow" | "shadowColour" | "route" | "start" | "end" | "font" | "layout" | "format";

export interface InspectorRow {
  id: RowId;
  name: string;
  /** What the objects have now. */
  value: string;
  /** The same for the tooltip and for screen readers, where the row shows a part of it as a picture. */
  says?: string;
  /** The backgrounds of the dots before a colour, "none" for no colour. */
  dots?: string[];
  icon?: IconName;
  /** The line that Stroke shows, where all have the same. */
  line?: { width: number; dash: DashStyle };
}

type Lines = Extract<BoardObject, { type: "connector" }>;

/** As many values are named one by one; of more the row says only how many there are. */
const FEW = 3;
/** As many dots stand side by side. */
const DOTS = 4;

const distinct = <T>(values: readonly T[]): T[] => [...new Set(values)];
/** The values by name, or their number: "2, 3, 6" or "5 widths". */
const listed = (values: readonly string[], many: string): string => (values.length > FEW ? `${values.length} ${many}` : values.join(", "));
const named = <T extends string | number>(choices: readonly Choice<T>[], value: T): string => choices.find((c) => c.value === value)?.name ?? String(value);

interface Paint {
  says: string;
  dot: string;
  isColor: boolean;
}

const plainPaint = (color: string): Paint => ({ says: color, dot: swatchOf(color)!, isColor: true });
const NO_PAINT: Paint = { says: "None", dot: "none", isColor: false };
/** The thin edge of a frame. */
const THIN = "Thin";
const THIN_PAINT: Paint = { says: THIN, dot: EDGE_COLOR, isColor: false };

function fillPaint(o: ShapeObject): Paint {
  const g = gradientOf(o);
  if (o.fill === undefined) return NO_PAINT;
  if (!g) return plainPaint(o.fill);
  return gradientPaint(g.kind, o.fill, secondOf(g), g.kind === "linear" ? directionOf(o, g) : 180);
}

/** The angle counts from the top, clockwise, as in CSS. */
const gradientPaint = (kind: "linear" | "radial", first: string, second: string, angle: number): Paint =>
  kind === "linear" ? { says: "Linear", dot: `linear-gradient(${Math.round(angle)}deg, ${first}, ${second})`, isColor: false } : { says: "Radial", dot: `radial-gradient(${first}, ${second})`, isColor: false };

/** What a colour's row says, for the colours of all objects it is for. */
function painted(paints: readonly Paint[]): Pick<InspectorRow, "value" | "dots" | "says"> {
  const all = [...new Map(paints.map((p) => [`${p.says} ${p.dot}`, p])).values()];
  const dots = all.slice(0, DOTS).map((p) => p.dot);
  if (all.length === 1) return { value: all[0].says, dots };
  const names = distinct(all.map((p) => p.says));
  const value = all.every((p) => p.isColor) ? `${all.length} colours` : names.length === all.length && all.length === 2 ? names.join(", ") : `${all.length} values`;
  return { value, dots, says: names.join(", ") };
}

/** What `objects` give, or for a tool, which has none, what its next object gets. */
const given = <T>(objects: readonly BoardObject[], of: (o: BoardObject) => readonly T[], next: readonly (T | null | undefined)[]): T[] => (objects.length ? objects.flatMap(of) : next.filter((v): v is T => v !== null && v !== undefined));

const ifShape = <T>(o: BoardObject, of: (s: ShapeObject) => T): T[] => (o.type === "shape" ? [of(o)] : []);
const ifArea = <T>(o: BoardObject, of: (area: ShapeObject) => T): T[] => {
  const area = areaOf(o);
  return area ? [of(area)] : [];
};
const ifLine = <T>(o: BoardObject, of: (l: Lines) => T): T[] => (o.type === "connector" ? [of(o)] : []);

/** What the row for the colour of lines is called: only shapes and frames have an outline, and only for texts is it the text's. */
export function lineName(choice: StyleChoice): "Outline" | "Line" | "Text" {
  return choice.lines ? "Line" : choice.area ? "Outline" : choice.texts ? "Text" : "Line";
}

/** Whether texts of `objects` take the colour of the row Outline or Line without being its name. */
export function textsFollow(objects: readonly BoardObject[]): boolean {
  const loose = objects.some((o) => o.type === "text") && objects.some((o) => o.type === "shape" || o.type === "frame" || o.type === "connector" || o.type === "stroke");
  return loose || objects.some((o) => o.type === "connector" && [o.text, o.startText, o.endText].some((t) => t?.trim()));
}

function linePaints(choice: StyleChoice, objects: readonly BoardObject[]): Paint[] {
  if (!objects.length) return [choice.area?.edge === "none" ? NO_PAINT : plainPaint(choice.color!)];
  return objects.flatMap((o) => {
    const area = areaOf(o);
    if (area) return [outlineOf(area) === "none" ? NO_PAINT : o.type === "frame" && isThin(o) ? THIN_PAINT : plainPaint(area.color)];
    return o.type === "connector" || o.type === "stroke" || o.type === "text" ? [plainPaint(o.color)] : [];
  });
}

const cornersSay = (corners: readonly number[]): string => (corners.every((c) => c === corners[0]) ? String(corners[0]) : corners.join(", "));
const BENDS = { all: "Smooth", none: "Sharp", some: "Some smooth" } as const;

function cornersRow(objects: readonly BoardObject[]): string {
  const radii = distinct(objects.flatMap((o) => (o.type === "shape" && o.shape === "rect" ? [cornersSay(cornersOf(o))] : [])));
  const bends = distinct(objects.flatMap((o) => (o.type === "shape" && o.shape === "polygon" ? [bendSays(o)] : [])));
  return [...(radii.length > 1 ? [`${radii.length} radii`] : radii), ...bends].join(", ");
}

function bendSays(o: ShapeObject): string {
  const bends = smoothness(o);
  return bends === "all" ? BENDS.all : bends === "none" ? BENDS.none : BENDS.some;
}

function arcRow(objects: readonly BoardObject[]): string {
  const arcs = objects.filter((o): o is ShapeObject => o.type === "shape" && o.shape === "arc");
  const ranges = distinct(arcs.map((o) => `${startOf(o)}° to ${endOf(o)}°`));
  const holes = distinct(arcs.filter((o) => !isArcLine(o)).map((o) => Math.round((o.hole ?? 0) * 1e4) / 100));
  const hole = holes.length > 1 ? [`${holes.length} holes`] : holes[0] ? [`hole ${holes[0]}%`] : [];
  return [ranges.length > 1 ? `${ranges.length} ranges` : ranges[0], ...hole].join(", ");
}

function strokeRow(choice: StyleChoice, objects: readonly BoardObject[]): Omit<InspectorRow, "id" | "name"> {
  // Shapes, and frames as the rectangles they look like; the thin edge has no width and no line style.
  const lined = objects.flatMap((o) => (o.type === "frame" && isThin(o) ? [] : [areaOf(o) ?? o])).filter((o) => o.type !== "shape" || outlineOf(o) !== "none");
  const thin = !!choice.area?.thin;
  const next = objects.length ? [] : [choice.width];
  const widths = distinct(given(lined, (o) => (o.type === "shape" || o.type === "connector" || o.type === "stroke" ? [o.width] : []), next)).sort((a, b) => a - b);
  const styles = distinct(
    given<DashStyle>(
      lined,
      (o) => (o.type === "shape" ? [outlineOf(o) as DashStyle] : o.type === "connector" ? [o.dash ?? "solid"] : o.type === "stroke" ? ["solid"] : []),
      objects.length ? [] : [choice.connector?.dash ?? (choice.area?.outline as DashStyle | undefined) ?? "solid"],
    ),
  );
  const ends = distinct(given(objects, (o) => (showsEnds(o) ? [endsOf(o)] : []), [choice.ends?.value]));
  const flat = ends.length > 1 ? ["some flat"] : ends[0] === "flat" ? ["flat"] : [];
  const value = [listed([...(thin ? [THIN] : []), ...widths.map(String)], "widths"), ...flat].join(", ");
  return {
    value,
    says: [value, ...styles].join(", "),
    ...(styles.length === 1 && !thin && { line: { width: widths.length === 1 ? widths[0] : 2, dash: styles[0] } }),
  };
}

/** One of some choices, with its icon while all have the same. */
function choiceRow<T extends string>(values: readonly T[], choices: readonly Choice<T>[], many: string, icon: (value: T) => IconName | undefined): Omit<InspectorRow, "id" | "name"> {
  const all = distinct(values);
  const only = all.length === 1 ? icon(all[0]) : undefined;
  return { value: listed(all.map((v) => named(choices, v).replace("…", "")), many), ...(only && { icon: only }) };
}

const headRow = (end: "start" | "end", heads: readonly HeadShape[]) => {
  const row = choiceRow(heads, end === "start" ? STARTS : ENDS, "heads", (head) => headIcon(end, head));
  return { ...row, value: row.value.replace("No head", "None") };
};

/** The font and the size always, the weight and the letter spacing only where they are set. */
function fontRow(choice: StyleChoice, objects: readonly BoardObject[]): string {
  const fonts = distinct(given<FontChoice>(objects, (o) => (o.type === "note" || o.type === "shape" || o.type === "connector" || o.type === "text" ? [o.font ?? SYSTEM_FONT.value] : []), [choice.font?.value]));
  const sizes = distinct(given(objects, (o) => (o.type === "shape" ? [o.textSize ?? DEFAULT_TEXT_SIZE] : o.type === "connector" ? [connectorTextSize(o)] : o.type === "text" ? [o.size] : []), [choice.shape?.textSize ?? choice.texts?.size]).map(shownSize));
  const lettered = (o: BoardObject) => (o.type === "shape" || o.type === "text" ? [o] : []);
  const weights = distinct(given(objects, (o) => lettered(o).map((l) => l.weight ?? ("regular" as const)), [choice.lettered?.weight]));
  const spacings = distinct(given(objects, (o) => lettered(o).map((l) => l.letterSpacing ?? 0), [choice.lettered?.spacing]));
  const font = fonts.length > 1 ? `${fonts.length} fonts` : named([...FONTS, SYSTEM_FONT] as Choice<FontChoice>[], fonts[0]);
  const size = sizes.length > 1 ? `, ${sizes.length} sizes` : sizes.length ? `${fonts.length > 1 ? "," : ""} ${sizes[0]}` : "";
  const weight = weights.length > 1 ? [`${weights.length} weights`] : weights.length && weights[0] !== "regular" ? [named(WEIGHTS, weights[0])] : [];
  const spacing = spacings.length > 1 ? [`${spacings.length} spacings`] : spacings[0] ? [`${Math.round(spacings[0] * 1000) / 10}%`] : [];
  return [`${font}${size}`, ...weight, ...spacing].join(", ");
}

const ALIGN_SAYS = { left: "Left", center: "Centred", right: "Right" } as const;
const FIT_SAYS = { shrink: "shrinks", grow: "grows", overflow: "overflows" } as const;

function layoutRow(objects: readonly BoardObject[]): string {
  const aligns = distinct(objects.flatMap((o) => ifShape(o, (s) => ALIGN_SAYS[s.textAlign ?? "center"])));
  const fits = distinct(objects.flatMap((o) => ifShape(o, (s) => FIT_SAYS[s.fit ?? "shrink"])));
  const widths = distinct(objects.flatMap((o) => (o.type === "text" ? [o.w === undefined ? "Auto width" : `${shownSize(o.w)} wide`] : [])));
  const shapes = aligns.length ? [aligns.join(" and "), fits.length > 2 ? `${fits.length} fits` : fits.join(" and ")] : [];
  return [...shapes, ...(widths.length > 2 ? [`${widths.length} widths`] : widths)].join(", ");
}

function formatRow(choice: StyleChoice, objects: readonly BoardObject[]): string {
  const marked = distinct(given(objects, (o) => (o.type === "note" || o.type === "shape" || o.type === "connector" || o.type === "text" ? [!!o.markdown] : []), [choice.markdown?.on]));
  const wraps = distinct(objects.map(wrapsCode).filter((on) => on !== null));
  const cut = wraps.length > 1 ? ["some code cut off"] : wraps[0] === false ? ["code cut off"] : [];
  return [...(marked.includes(true) ? ["Markdown"] : []), ...(marked.includes(false) ? ["Plain"] : []), ...cut].join(", ");
}

/** The rows from top to bottom, for `objects` as they show now, or without any for the next ones of a tool. A new row goes here; its popup
 * is in StyleRows.svelte. */
export function inspectorRows(choice: StyleChoice, objects: readonly BoardObject[]): InspectorRow[] {
  const { area, shape, connector, shadow } = choice;
  const nextFill = (): Paint[] => {
    if (!area || !area.fill || !isColor(area.fill)) return [NO_PAINT];
    const { kind, second } = area.gradient;
    return [kind === "linear" || kind === "radial" ? gradientPaint(kind, area.fill, second!.value!, 180) : plainPaint(area.fill)];
  };
  const textPaints = () => objects.flatMap((o) => (o.type === "shape" && o.text ? [o.textColor === undefined ? { says: "As the outline", dot: swatchOf(o.color)!, isColor: false } : plainPaint(o.textColor)] : []));
  const custom = objects.map(shadowLookOf).flatMap((look) => (look && typeof look === "object" ? [plainPaint(look.color)] : []));
  const rows: (InspectorRow | null | false)[] = [
    !!area && { id: "fill", name: "Fill", ...painted(objects.length ? objects.flatMap((o) => ifArea(o, fillPaint)) : nextFill()) },
    (choice.colors || !!area) && { id: "line", name: lineName(choice), ...painted(linePaints(choice, objects)) },
    !!shape?.textColor && { id: "text", name: "Text", ...painted(textPaints()) },
    !!choice.paper && { id: "paper", name: "Paper", ...painted(given(objects, (o) => (o.type === "note" ? [o.color] : []), [choice.paper.value]).map(plainPaint)) },
    !!shape && { id: "shape", name: "Shape", ...choiceRow(given(objects, (o) => ifShape(o, entryOf), [shape.kind]), KINDS, "shapes", kindIcon) },
    (!!shape?.corners || !!shape?.bends) && { id: "corners", name: "Corners", value: cornersRow(objects) },
    !!shape?.arc && { id: "arc", name: "Arc", value: arcRow(objects) },
    choice.widths && { id: "stroke", name: "Stroke", ...strokeRow(choice, objects) },
    !!shadow && { id: "shadow", name: "Shadow", ...choiceRow(objects.length ? objects.map(shadowLookOf).filter((look) => look !== undefined).map(kindOfShadow) : [shadow.kind!], SHADOW_CHOICES, "shadows", () => undefined) },
    !!shadow?.custom && { id: "shadowColour", name: "Shadow colour", ...painted(objects.length ? custom : [plainPaint(shadow.custom.color!)]) },
    !!connector && { id: "route", name: "Route", ...choiceRow(given(objects, (o) => ifLine(o, (l) => l.route ?? "straight"), [connector.route]), ROUTE_CHOICES, "routes", routeIcon) },
    !!connector && { id: "start", name: "Start", ...headRow("start", given(objects, (o) => ifLine(o, (l) => l.startHead ?? "none"), [connector.startHead])) },
    !!connector && { id: "end", name: "End", ...headRow("end", given(objects, (o) => ifLine(o, (l) => l.endHead ?? "none"), [connector.endHead])) },
    !!choice.font && { id: "font", name: "Font", value: fontRow(choice, objects) },
    (!!shape?.text || !!choice.textWidth) && { id: "layout", name: "Layout", value: layoutRow(objects) },
    (!!choice.markdown || !!choice.wrapCode) && { id: "format", name: "Format", value: formatRow(choice, objects) },
  ];
  return rows.filter((row): row is InspectorRow => !!row);
}

/** What the row of the position and size says after the numbers: the angle and the opacity where they are set. */
export function placeExtras(angle: number | null, opacities: readonly number[]): string[] {
  const shown = distinct(opacities.map((o) => Math.round(o * 1000) / 10));
  const opacity = shown.length > 1 ? [`${shown.length} opacities`] : shown.length && shown[0] !== 100 ? [`${shown[0]}%`] : [];
  return [...(angle ? [`${angle}°`] : []), ...opacity];
}
