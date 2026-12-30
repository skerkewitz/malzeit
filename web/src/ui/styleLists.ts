// The values the style controls offer, each with its name and icon, for the quick bar's menus,
// the inspector's rows and the toolbar's row: one list wherever a value can be chosen.
import { COLORS, DASH_STYLES, familyOf, FILL_COLORS, FILL_KINDS, HEAD_SHAPES, HIGHLIGHT_COLORS, inPaletteOf, LINE_ENDS, MORE_SHAPES, NOTE_COLORS, opacityOf, opaque, OUTLINE_STYLES, ownPaletteColors, paletteRows, RADII, ROUTES, SHADOW_KINDS, SHAPE_KINDS, SHAPE_MEANINGS, TEXT_ALIGNS, TEXT_COLORS, TEXT_FITS, TEXT_FONTS, TEXT_SIZES, TEXT_WEIGHTS, type FillKind, type HeadShape, type LineEnds, type NamedColor, type OutlineStyle, type Route, type ShadowKind, type ShapeEntry, type TextAlign, type TextFit, type TextFont, type TextWeight } from "../engine";
import { boardPalette } from "./boardPalette.svelte";
import type { Choice, ChoiceGroup } from "./choice";
import type { IconName } from "./icons";
import { KEYS } from "./keys";

/** "hollow-triangle": "HollowTriangle", as the icons are named. */
const camel = (s: string) => s.split("-").map((w) => w[0].toUpperCase() + w.slice(1)).join("");

/** The icon of a head at one end; of no head when the connectors differ. */
export const headIcon = (end: "start" | "end", head: HeadShape | null) => `${end}${camel(head ?? "none")}` as IconName;
export const routeIcon = (route: Route | null) => `route${camel(route ?? "straight")}` as IconName;

const heads = (end: "start" | "end"): Choice<HeadShape>[] => HEAD_SHAPES.map((h) => ({ ...h, icon: headIcon(end, h.value), spoken: `${camel(end)}: ${h.name}` }));
export const STARTS = heads("start");
export const ENDS = heads("end");
export const ROUTE_CHOICES: Choice<Route>[] = ROUTES.map((r) => ({ ...r, icon: routeIcon(r.value) }));
export const DASHES = DASH_STYLES.map((d) => ({ ...d, icon: d.value }));
const NO_OUTLINE = { icon: "noOutline", spoken: "No outline" } as const;
export const OUTLINES: Choice<OutlineStyle>[] = OUTLINE_STYLES.map((o) => (o.value === "none" ? { ...o, ...NO_OUTLINE } : { ...o, icon: o.value }));

const ABOUT_SHADOW: Record<ShadowKind, Pick<Choice, "icon" | "detail" | "spoken">> = {
  none: { icon: "noOutline", detail: "No shadow", spoken: "No shadow" },
  raised: { icon: "raised", detail: "As if it lay above the board", spoken: "Raised shadow" },
  sunken: { icon: "sunken", detail: "As if it lay below the board", spoken: "Sunken shadow" },
  custom: { icon: "sliders", detail: "Set where it lies, its blur and its colour", spoken: "Custom shadow" },
};
export const SHADOW_CHOICES: Choice<ShadowKind>[] = SHADOW_KINDS.map((k) => ({ ...k, ...ABOUT_SHADOW[k.value] }));
export const SHADOW_SIDES: Choice<"outside" | "inside">[] = [
  { value: "outside", name: "Outside", detail: "Around the shape, as if it lay above the board", spoken: "Shadow outside" },
  { value: "inside", name: "Inside", detail: "On the shape, as if it lay below the board", spoken: "Shadow inside" },
];
export const shadowColors = (): Choice[] => few(COLORS).map((c) => ({ ...c, spoken: `${c.name} shadow` }));

export const LINE_END_CHOICES: Choice<LineEnds>[] = LINE_ENDS.map((e) => ({ ...e, icon: `ends${e.name}`, spoken: `${e.name} ends` }));

const FORM_ICONS: Partial<Record<ShapeEntry, IconName>> = { decision: "diamond", system: "cornersNone", store: "cylinder" };
/** The icon of a shape: its form; of several that differ, the shape tool's. */
export const kindIcon = (kind: ShapeEntry | null): IconName => (kind ? (FORM_ICONS[kind] ?? (kind as IconName)) : "shapes");
/** The shapes as they are offered everywhere: by their meaning first, then the plain ones and the
 * further shapes of a flowchart. */
export const KIND_GROUPS: readonly ChoiceGroup<ShapeEntry>[] = [...SHAPE_MEANINGS, { name: "Plain shapes", shapes: SHAPE_KINDS as readonly { kind: ShapeEntry; name: string; says?: string }[] }, { name: "More shapes", shapes: MORE_SHAPES }].map((g) => ({
  name: g.name,
  items: g.shapes.map((k) => ({ value: k.kind, name: k.name, icon: kindIcon(k.kind), ...(k.says && { detail: k.says }), ...(k.kind === "ellipse" ? { key: KEYS.ellipse } : {}) })),
}));
export const KINDS = KIND_GROUPS.flatMap((g) => g.items);
export const CORNERS = RADII.map((r) => ({ ...r, icon: `corners${r.name}` as IconName }));

export const swatches = (colors: readonly NamedColor[]): Choice[] => colors.map((c) => ({ ...c, swatch: c.value }));
/** The few that stand side by side: those of `colors` the board's palette has, and in the places of
 * the others the first ones added to it. */
const few = (colors: readonly NamedColor[]): Choice[] => swatches([...inPaletteOf(boardPalette(), colors), ...ownPaletteColors(boardPalette())].slice(0, colors.length));
export const lineColors = (): Choice[] => few(COLORS);
/** The highlighter's stay as they are: they are not among the colours of the board's palette. */
export const highlightColors = (): Choice[] => swatches(HIGHLIGHT_COLORS);
export const noteFills = (): Choice[] => few(NOTE_COLORS);
/** What stands before the colours where an object can do without one of its own, and its value for the
 * controls, which is no colour: a shape without a fill, and a text in the colour of the outline. */
export const NO_FILL: Choice = { value: "none", name: "No fill", swatch: "none" };
export const AS_OUTLINE: Choice = { value: "outline", name: "As the outline", swatch: "outline" };
/** Whether `value` of a colour control is a colour. */
export const isColor = (value: string | null): value is string => value !== null && value !== NO_FILL.value && value !== AS_OUTLINE.value;

export const textColors = (): Choice[] => [{ ...AS_OUTLINE, spoken: "Text as the outline" }, ...few(TEXT_COLORS).map((c) => ({ ...c, spoken: `${c.name} text` }))];
export const fills = (): Choice[] => [NO_FILL, ...few(FILL_COLORS)];

/** How a shape can be filled, and the colours a gradient can end with. */
const ABOUT_FILL: Record<FillKind, string> = { plain: "One colour", linear: "From one colour to another along a line", radial: "From one colour in the middle to another around it" };
export const FILL_CHOICES: Choice<FillKind>[] = FILL_KINDS.map((k) => ({ ...k, detail: ABOUT_FILL[k.value], spoken: `${k.name} fill` }));
export const secondColors = (): Choice[] => few(FILL_COLORS).map((c) => ({ ...c, spoken: `${c.name} as the second colour` }));

const inRows = (): NamedColor[] => paletteRows(boardPalette()).flatMap((row) => [...row.colors]);
export const inPalette = (color: string): boolean => inRows().some((c) => c.value === color);

/** The name of a colour: that of `own`, the few it is chosen from, or the palette's, else its hex
 * value, with its opacity where it has one. */
export function colorName(color: string | null, own: readonly NamedColor[] = []): string {
  if (color === null) return "Mixed";
  if (!isColor(color)) return color === NO_FILL.value ? NO_FILL.name : AS_OUTLINE.name;
  const solid = opaque(color);
  const name = [...own, ...inRows()].find((c) => c.value === solid)?.name ?? solid;
  return color === solid ? name : `${name}, ${Math.round(opacityOf(color) * 100)}%`;
}

/** The opacity that stays when another colour is picked in place of `color`: its own, but not that of
 * a colour nobody can see. */
export const keptOpacity = (color: string | null): number => (isColor(color) ? opacityOf(color) || 1 : 1);

/** The background of a swatch in `color`: over a chequered one when it is see-through, and none for what
 * is no colour, which `swatchLook` draws. */
export function swatchOf(color: string | null): string | undefined {
  if (!isColor(color)) return undefined;
  return color === opaque(color) ? color : `linear-gradient(${color}, ${color}), repeating-conic-gradient(#ccc 0 25%, #fff 0 50%) 0 0 / 8px 8px`;
}

/** The class of a swatch for what is no colour, null for colours that differ. */
export const swatchLook = (color: string | null): string | false => !isColor(color) && `ui-${color ?? "mixed"}`;

/** Whether a mark in the accent colour could not be told from `color`, so that a white line has to part them. */
export function nearAccent(color: string): boolean {
  const solid = opaque(color);
  return [0x0d, 0x6f, 0xe0].reduce((sum, v, i) => sum + (parseInt(solid.slice(1 + 2 * i, 3 + 2 * i), 16) - v) ** 2, 0) < 8000;
}

export const SIZES: Choice<number>[] = TEXT_SIZES.map((value) => ({ value, name: String(value), spoken: `Text size ${value}` }));
/** A text size as its controls show it, in tenths: a text resized by its handles can have any. Empty for
 * sizes that differ. */
export const shownSize = (size: number | null): string => (size === null ? "" : String(Math.round(size * 10) / 10));
const ABOUT_FONT: Record<TextFont, string> = { sans: "Inter", serif: "Source Serif 4", mono: "JetBrains Mono", hand: "Shantell Sans" };
export const FONTS: (Choice<TextFont> & { family: string })[] = TEXT_FONTS.map((f) => ({ ...f, detail: ABOUT_FONT[f.value], family: familyOf({ family: f.value }) }));
/** The font of objects without one of malzeit's, as those from before it had any. */
export const SYSTEM_FONT = { value: "system", name: "System font", detail: "The system's font" } as const satisfies Choice;
/** A font as its controls show it. */
export type FontChoice = TextFont | typeof SYSTEM_FONT.value;
export const WEIGHTS: Choice<TextWeight | "regular">[] = TEXT_WEIGHTS.map((w) => ({ ...w, spoken: `${w.name} weight` }));
/** A letter spacing in percent of the text size, as its controls show it; null for some that differ. */
export const shownSpacing = (spacing: number | null): number | null => (spacing === null ? null : Math.round(spacing * 1000) / 10);
const ALIGN_ICONS: Record<TextAlign, IconName> = { left: "textLeft", center: "textCenter", right: "textRight" };
export const ALIGNS: Choice<TextAlign>[] = TEXT_ALIGNS.map((a) => ({ ...a, icon: ALIGN_ICONS[a.value], spoken: `Text ${a.name.toLowerCase()}` }));
export const FITS: readonly Choice<TextFit>[] = TEXT_FITS;

/** The name of the chosen value, for the tooltip of the button that opens a menu. */
export function nameOf<T extends string | number>(choices: readonly Choice<T>[], value: T | null): string {
  return choices.find((c) => c.value === value)?.name ?? "Mixed";
}
