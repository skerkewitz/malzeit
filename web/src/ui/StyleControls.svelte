<script lang="ts">
  // The colours, widths and shape controls of a StyleChoice, for the quick bar (in one row) and
  // the inspector (a row each, in the groups of StyleGroups.svelte). Line colours come with the widths; note colours
  // come alone. Shapes add their kind, fill and outline style, and on the board their text size
  // and fit and the corners of rectangles; the quick bar shows only the kind and the fill, as
  // menus, when only shapes are selected, and the corners when only rectangles are (quick-bar
  // spec, "Shapes in the quick bar", "Text colour in the quick bar", "Corners in the quick bar"). The quick bar shows the line
  // colour as one button that opens the palette (`colorMenu`), right after the fill; the tool option bar of the pen and the highlighter, which
  // shares the bar layout, shows them side by side (quick-bar spec, "The line colour in the
  // quick bar").
  import type { Snippet } from "svelte";
  import { HIGHLIGHT_COLORS, LETTER_SPACING, MAX_HOLE, MAX_RADIUS, MAX_SHADOW_BLUR, MAX_SHADOW_OFFSET, type GradientChanges, type ShapeEntry, type ShadowKind, type StyleChanges } from "../engine";
  import Button from "./Button.svelte";
  import type { Choice, ChoiceGroup } from "./choice";
  import ChoiceMenu from "./ChoiceMenu.svelte";
  import ChoiceRow from "./ChoiceRow.svelte";
  import ColorChoice from "./ColorChoice.svelte";
  import ColorMenu from "./ColorMenu.svelte";
  import FontControl from "./FontControl.svelte";
  import FontMenu from "./FontMenu.svelte";
  import Icon from "./Icon.svelte";
  import { keyLabel } from "./keys";
  import NumberField from "./NumberField.svelte";
  import type { StyleChoice } from "./styleChoice";
  import StyleGroups from "./StyleGroups.svelte";
  import { setCollapsed, type GroupId, type StyleRow } from "./inspectorGroups.svelte";
  import TextSizeControl from "./TextSizeControl.svelte";
  import TextSizeMenu from "./TextSizeMenu.svelte";
  import TextWidthControl from "./TextWidthControl.svelte";
  import { tooltip } from "./tooltip.svelte";
  import { numberField } from "./typedField";
  import { ALIGNS, AS_OUTLINE, colorName, CORNERS, DASHES, ENDS, FILL_CHOICES, fills, FITS, FONTS, headIcon, highlightColors, KIND_GROUPS, kindIcon, KINDS, LINE_END_CHOICES, lineColors, nameOf, NO_FILL, noteFills, OUTLINES, ROUTE_CHOICES, routeIcon, SHADOW_CHOICES, SHADOW_SIDES, shadowColors, shownSize, STARTS, secondColors, shownSpacing, SYSTEM_FONT, swatchLook, swatchOf, textColors, WEIGHTS } from "./styleLists";
  import WidthControl from "./WidthControl.svelte";
  import WidthMenu from "./WidthMenu.svelte";

  let {
    choice,
    ids,
    layout,
    colorMenu = false,
    heading,
    first,
    onswapheads,
    onchange,
    onpreview,
  }: {
    choice: StyleChoice;
    /** The objects it is for; left out for the next ones of a tool. */
    ids?: string[];
    layout: "bar" | "panel";
    /** The line colour as one button, for the quick bar; note colours stay swatches. */
    colorMenu?: boolean;
    /** What stands above the panel's groups; the bar has none. */
    heading?: Snippet;
    /** What stands between the heading and the groups. */
    first?: Snippet;
    /** Swaps the heads of the selected connectors; left out where there is nothing to swap. */
    onswapheads?: (() => void) | undefined;
    /** What the user picked; with `ids` for these objects, also when others are selected by now. */
    onchange: (changes: StyleChanges, ids?: string[]) => void;
    /** Shows a style on the objects while the width control is dragged or the colour picker is open;
     * null ends it. `ids` as for a change. */
    onpreview: (changes: StyleChanges | null, ids?: string[]) => void;
  } = $props();

  let connector = $derived(choice.connector);
  let shape = $derived(choice.shape);
  let onNotes = $derived(choice.kind === "note");
  let colors = $derived(onNotes ? noteFills() : choice.highlights ? highlightColors() : lineColors());
  /** The highlighter's colours have names of their own, and stand first in the quick bar's palette. */
  let row = $derived(choice.highlights ? { name: "Highlighter colours", colors: HIGHLIGHT_COLORS.map((c) => ({ name: `Highlighter ${c.name.toLowerCase()}`, value: c.value })) } : undefined);

  const colorChange = (color: string): StyleChanges => (onNotes ? { noteColor: color } : { color });
  const fillChange = (fill: string): StyleChanges => ({ fill: fill === NO_FILL.value ? null : fill });
  const secondChange = (second: string): StyleChanges => ({ gradient: { second } });
  const regrade = (gradient: GradientChanges) => onchange({ gradient });
  /** What a field for a number does with `change`: makes it with the number taken, and shows it while the number is typed. */
  const numbered = (change: (typed: number) => StyleChanges) => ({
    ontake: (typed: number) => onchange(change(typed)),
    onpreview: (typed: number | null) => onpreview(typed === null ? null : change(typed)),
  });
  const textChange = (color: string): StyleChanges => ({ textColor: color === AS_OUTLINE.value ? null : color });
  const shadowChange = (color: string): StyleChanges => ({ shadow: { color } });
  const preview = (change: (value: string) => StyleChanges) => (value: string | null) => onpreview(value === null ? null : change(value));
  const pickWidth = (width: number, ids?: string[]) => onchange({ width }, ids);
  const previewWidth = (width: number | null, ids?: string[]) => onpreview(width === null ? null : { width }, ids);

  /** The Markdown switch, and the tooltips it has for shapes and texts. */
  const markdown = (formatted: string, typed: string): Choice[] => [
    { value: "markdown", name: "Markdown", detail: formatted },
    { value: "plain", name: "Plain", detail: typed },
  ];
  const TEXT_MARKDOWN = markdown("Bold, headings, lists, checkboxes and links", "The text as typed");
  const NOTE_MARKDOWN = markdown("Bold, lists and checkboxes, aligned left", "The text as typed, centred");

  const CODE_LINES: Choice[] = [
    { value: "wrap", name: "Wrap", detail: "Long lines of code go on below" },
    { value: "cut", name: "Cut off", detail: "Long lines of code end at the edge" },
  ];

  const BENDS: Choice[] = [
    { value: "sharp", name: "Sharp", detail: `All corners. ${keyLabel("Alt+click")} on a corner switches that one`, spoken: "All corners sharp" },
    { value: "smooth", name: "Smooth", detail: `The outline curves through all corners. ${keyLabel("Alt+click")} on a corner switches that one`, spoken: "All corners smooth" },
  ];

  /** Where the line stops at an object that its start or end sticks to. */
  const placesOf = (end: "Start" | "End"): Choice[] => [
    { value: "edge", name: "At the edge", detail: "The line stops at the object's outline", spoken: `${end} at the edge` },
    { value: "place", name: "At its place", detail: "The line goes on to the place in the object it sticks to", spoken: `${end} at its place` },
  ];

  let lineMenu = $derived(colorMenu && choice.kind === "line");
  /** The line colour follows the fill, in the shapes' group, when there is one. */
  let colorFirst = $derived(lineMenu && !!shape && choice.onlyShapes);

  /** Shapes and lines are selected together: one colour and width for both. */
  let both = $derived(!!shape && choice.lines && (choice.widths || !!connector));
  let outlineItems = $derived(shape?.canLackOutline ? OUTLINES : OUTLINES.filter((o) => o.value !== "none"));
  /** Only texts take the colour, so it stands with their other settings. */
  let ofTexts = $derived(choice.kind === "line" && !choice.widths && !shape);
  let strokes: GroupId = $derived(both ? "outline-and-line" : shape ? "outline" : "line");
  /** Where the texts that have no colour of their own get theirs from. */
  let following = $derived(both ? "As the outline or line" : shape ? "As the outline" : "As the line");
  /** Beside the text colour of shapes, which leaves the other texts as they are, it says whose it means. */
  let followingToo = $derived(shape?.textColor ? `Other texts ${following.toLowerCase()}` : following);
  let size = $derived(shape ? shape.textSize : (choice.texts?.size ?? null));
  let format = $derived(!choice.markdown || choice.markdown.on === null ? null : choice.markdown.on ? "markdown" : "plain");
  let code = $derived(!choice.wrapCode || choice.wrapCode.on === null ? null : choice.wrapCode.on ? "wrap" : "cut");

  /** What stands in the heading of Outline or Line alone. */
  const apart = (brief: Snippet) => (both ? {} : { brief });
  const styleSays = (of: string, style: string) => (both ? `${of} ${style.toLowerCase()}` : style);

  /** After the style, that of the line when shapes and lines are selected together. */
  let endsRow: StyleRow = $derived({ group: strokes, label: "Ends", control: lineEnds, says: `ends ${nameOf(LINE_END_CHOICES, choice.ends?.value ?? null).toLowerCase()}` });

  /** The inspector's rows. "Outline and line" has room for colour and width only when it is collapsed; its
   * tooltip says the rest. A new row goes here, after the row of its group it follows; the groups and
   * their order are in inspectorGroups.svelte.ts. */
  let rows: StyleRow[] = $derived([
    ...when(shape, (s): StyleRow[] => [
      { group: "shape", label: "Happens", control: happens, brief: kindBrief, says: nameOf(KINDS, s.kind) },
      { group: "shape", label: "Exists", control: exists },
      { group: "shape", label: "Plain", control: plain },
      { group: "shape", label: "More", control: further },
      ...when(s.arc, (a): StyleRow[] => [{ group: "shape", label: "Angles", control: arcAngles, says: `from ${degrees(a.start)} to ${degrees(a.end)}` }]),
      ...when(s.arc?.hole, (h): StyleRow[] => [{ group: "shape", label: "Hole", control: arcHole, says: h.share === null ? "hole mixed" : `hole ${inPercent(h.share)}%` }]),
      ...when(s.bends, (b): StyleRow[] => [{ group: "shape", label: "Corners", control: bends, says: `corners ${b.value ?? "mixed"}` }]),
      ...when(s.corners, (c): StyleRow[] => [{ group: "shape", label: "Corners", control: cornerField, says: `corners ${allCorners(c) ?? "mixed"}` }]),
      ...when(s.corners && eachCorner, (): StyleRow[] => [{ group: "shape", label: "", control: cornerFields }]),
    ]),
    ...when(onNotes, (): StyleRow[] => [{ group: "fill", label: "Colour", control: panelColors }]),
    ...when(shape, (): StyleRow[] => [{ group: "fill", label: "Colour", control: fillColors, brief: fillBrief, says: colorName(shape!.fill) }]),
    ...when(shape?.gradient, (g): StyleRow[] => [
      { group: "fill", label: "Kind", control: fillKinds, says: nameOf(FILL_CHOICES, g.kind).toLowerCase() },
      ...when(g.second, (s): StyleRow[] => [{ group: "fill", label: "Second", control: secondColor, brief: secondBrief, says: `to ${colorName(s.value).toLowerCase()}` }]),
      ...when(g.linear, (l): StyleRow[] => [{ group: "fill", label: "Angle", control: gradientAngle, says: `angle ${degrees(l.angle)}` }]),
      ...when(g.radial, (r): StyleRow[] => [
        { group: "fill", label: "Centre", control: gradientCentre, says: `centre ${r.x ?? "mixed"}, ${r.y ?? "mixed"}` },
        { group: "fill", label: "Reach", control: gradientReach, says: r.reach === null ? "reach mixed" : `reach ${r.reach}%` },
      ]),
    ]),
    ...when(choice.kind === "line" && choice.colors, (): StyleRow[] => [{ group: ofTexts ? "text" : strokes, label: "Colour", control: panelColors, brief: colorBrief, says: colorName(choice.color, choice.highlights ? HIGHLIGHT_COLORS : []) }]),
    ...when(choice.widths, (): StyleRow[] => [{ group: strokes, label: "Width", control: widths, brief: widthBrief, says: `width ${choice.width ?? "mixed"}` }]),
    ...when(shape, (s): StyleRow[] => [{ group: strokes, label: both ? "Outline" : "Style", control: outlines, ...apart(outlineBrief), says: styleSays("outline", nameOf(OUTLINES, s.outline)) }]),
    ...when(!connector && choice.ends, (): StyleRow[] => [endsRow]),
    ...when(connector, (c): StyleRow[] => [
      { group: strokes, label: both ? "Line" : "Style", control: dashes, ...apart(dashBrief), says: styleSays("line", nameOf(DASHES, c.dash)) },
      ...when(choice.ends, (): StyleRow[] => [endsRow]),
      { group: strokes, label: "Route", control: routes, ...apart(routeBrief), says: nameOf(ROUTE_CHOICES, c.route) },
      { group: strokes, label: "Start", control: starts, ...apart(startBrief), says: `start ${nameOf(STARTS, c.startHead)}` },
      ...when(c.startExact, (e): StyleRow[] => [{ group: strokes, label: "", control: startPlaces, ...(e.on && { says: "start at its place" }) }]),
      ...when(onswapheads, (): StyleRow[] => [{ group: strokes, label: "", control: swapping }]),
      { group: strokes, label: "End", control: ends, ...apart(endBrief), says: `end ${nameOf(ENDS, c.endHead)}` },
      ...when(c.endExact, (e): StyleRow[] => [{ group: strokes, label: "", control: endPlaces, ...(e.on && { says: "end at its place" }) }]),
    ]),
    ...when(choice.shadow, (s): StyleRow[] => [
      { group: "shadow", label: "Look", control: shadowKinds, brief: shadowBrief, says: nameOf(SHADOW_CHOICES, s.kind) },
      ...when(s.custom, (c): StyleRow[] => [
        { group: "shadow", label: "Offset", control: shadowOffset, says: `${c.x ?? "mixed"} right, ${c.y ?? "mixed"} down` },
        { group: "shadow", label: "Blur", control: shadowBlur, says: `blur ${c.blur ?? "mixed"}` },
        { group: "shadow", label: "Colour", control: shadowColor, says: colorName(c.color) },
        { group: "shadow", label: "Side", control: shadowSide, says: nameOf(SHADOW_SIDES, c.side).toLowerCase() },
      ]),
      ...when(s.unseen, (): StyleRow[] => [{ group: "shadow", label: "", control: shadowUnseen }]),
    ]),
    ...when(shape?.textColor, (t): StyleRow[] => [{ group: "text", label: "Colour", control: textColorsOfShapes, brief: textColorBrief, says: colorName(t.value) }]),
    ...when(choice.kind === "line" && choice.texts && !ofTexts, (): StyleRow[] => [{ group: "text", label: shape?.textColor ? "" : "Colour", control: follows, brief: followsBrief, says: followingToo }]),
    ...when(shape ?? choice.texts, (): StyleRow[] => [{ group: "text", label: "Size", control: textSizes, brief: sizeBrief, says: `size ${shownSize(size) || "mixed"}` }]),
    ...when(choice.font, (f): StyleRow[] => [{ group: "text", label: "Font", control: fonts, brief: fontBrief, says: f.value ? nameOf([...FONTS, SYSTEM_FONT], f.value) : "fonts mixed" }]),
    ...when(choice.lettered, (l): StyleRow[] => [
      { group: "text", label: "Weight", control: weights, ...(l.weight !== "regular" && { says: l.weight ? nameOf(WEIGHTS, l.weight) : "weights mixed" }) },
      { group: "text", label: "Spacing", control: spacings, ...(l.spacing !== 0 && { says: l.spacing === null ? "letter spacing mixed" : `letter spacing ${shownSpacing(l.spacing)}%` }) },
    ]),
    ...when(choice.textWidth, (t): StyleRow[] => [{ group: "text", label: "Width", control: textWidths, says: t.value === "auto" ? "no width" : `text width ${shownSize(t.value) || "mixed"}` }]),
    ...when(shape?.text, (t): StyleRow[] => [
      { group: "text", label: "Align", control: aligns, brief: alignBrief, says: nameOf(ALIGNS, t.align) },
      { group: "text", label: "Fit", control: fits, brief: fitBrief, says: nameOf(FITS, t.fit) },
    ]),
    ...when(choice.markdown, (): StyleRow[] => [{ group: "text", label: "Format", control: formats, ...(onNotes && { brief: formatBrief }), says: nameOf(TEXT_MARKDOWN, format) }]),
    ...when(choice.wrapCode, (): StyleRow[] => [{ group: "text", label: "Code", control: codeLines, says: `code ${nameOf(CODE_LINES, code).toLowerCase()}` }]),
  ]);

  /** Its settings show at once, also when the group was collapsed while it was a single row. */
  function pickShadow(kind: ShadowKind): void {
    if (kind === "custom") setCollapsed(false, { keeps: ["shadow"] });
    onchange({ shadow: kind });
  }

  const degrees = (angle: number | null) => (angle === null ? "mixed" : `${angle}°`);
  const inPercent = (share: number | null) => (share === null ? null : Math.round(share * 1e4) / 100);

  const CORNER_NAMES = ["Top left", "Top right", "Bottom right", "Bottom left"];
  /** The radius of all corners, null when the corners or the rectangles differ. */
  const allCorners = (corners: (number | null)[]) => (corners.every((c) => c !== null && c === corners[0]) ? corners[0] : null);
  let eachCorner = $state(false);

  /** The rows for `value`, none where there is nothing to set. */
  function when<T>(value: T | null | undefined | false, of: (value: T) => StyleRow[]): StyleRow[] {
    return value ? of(value) : [];
  }

  const LOSES_MEANING = "Other corners take the meaning away";
  const cornersTip = (label: string) => (shape?.cornersMean ? { label, detail: LOSES_MEANING } : undefined);

  /** A typed radius, kept between 0 and MAX_RADIUS. */
  const radiusOf = (typed: number) => Math.min(MAX_RADIUS, Math.max(0, Math.round(typed * 10) / 10));

  /** A typed letter spacing in percent, as a share between the least and the most. */
  const spacingOf = (typed: number) => Math.min(LETTER_SPACING.max, Math.max(LETTER_SPACING.min, Math.round(typed * 10) / 1000));

  const allRounded = numbered((typed) => ({ radius: radiusOf(typed) }));
  const cornerRounded = (i: number) => numbered((typed) => ({ radius: [0, 1, 2, 3].map((j) => (j === i ? radiusOf(typed) : null)) }));
</script>

{#snippet colorSwatches()}
  <ColorChoice more="More colours" items={colors} value={choice.color} onpick={(color) => onchange(colorChange(color))} onpreview={preview(colorChange)} />
{/snippet}

{#snippet colorButton()}
  <ColorMenu label="Line colour" tip={{ label: "Line colour", detail: colorName(choice.color, choice.highlights ? HIGHLIGHT_COLORS : []) }} value={choice.color} {row} onpick={(color) => onchange({ color })} onpreview={preview(colorChange)} triggerClass="ui-icon-btn ui-small menu-btn">
    {#snippet trigger(now)}<span class={["ring", { mixed: now === null }]} style:border-color={now ?? undefined}></span><Icon name="chevronDown" size={10} />{/snippet}
  </ColorMenu>
{/snippet}

{#snippet textSizes()}<TextSizeControl value={size} onsize={(textSize) => onchange({ textSize })} onpreview={numbered((textSize) => ({ textSize })).onpreview} />{/snippet}

{#snippet fonts()}<FontControl value={choice.font!.value} {onchange} {onpreview} />{/snippet}
{#snippet fontBrief()}{const own = $derived(FONTS.find((f) => f.value === choice.font!.value))}{#if own}<span style:font-family={own.family}>Aa</span>{/if}{/snippet}

{#snippet weights()}<ChoiceRow label="Weight" items={WEIGHTS} selected={choice.lettered!.weight} onpick={(weight) => onchange({ weight })} />{/snippet}

{#snippet spacings()}
  <div class="spacing">
    <NumberField label="Letter spacing" detail="The room between letters, in percent of the text size" value={shownSpacing(choice.lettered!.spacing)} min={100 * LETTER_SPACING.min} max={100 * LETTER_SPACING.max} step={1} {...numbered((typed) => ({ letterSpacing: spacingOf(typed) }))} />
    <span>%</span>
  </div>
{/snippet}

{#snippet textWidths()}<TextWidthControl value={choice.textWidth!.value} onwidth={(textWidth) => onchange({ textWidth })} onpreview={numbered((textWidth) => ({ textWidth })).onpreview} />{/snippet}

{#snippet textLetter(now: string | null)}
  <span class={["letter", { mixed: now === null }]} style:--ink={now === AS_OUTLINE.value ? (choice.color ?? undefined) : swatchOf(now)}>A</span>
{/snippet}

{#snippet panelColors()}
  <ColorChoice label={onNotes ? "Fill" : ofTexts ? "Text colour" : both ? "Outline and line colour" : shape ? "Outline colour" : "Line colour"} more="More colours" items={colors} value={choice.color} onpick={(color) => onchange(colorChange(color))} onpreview={preview(colorChange)} />
{/snippet}

{#snippet colorBrief()}
  {#if ofTexts}{@render textLetter(choice.color)}{:else}<span class={["ring", { mixed: choice.color === null }]} style:border-color={choice.color ?? undefined}></span>{/if}
{/snippet}

{#snippet kinds(group: ChoiceGroup<ShapeEntry>)}
  <ChoiceRow label={group.name} look="fours" iconSize={15} items={group.items} selected={shape!.kind} onpick={(shapeKind) => onchange({ shapeKind })} />
{/snippet}
{#snippet happens()}{@render kinds(KIND_GROUPS[0])}{/snippet}
{#snippet exists()}{@render kinds(KIND_GROUPS[1])}{/snippet}
{#snippet plain()}{@render kinds(KIND_GROUPS[2])}{/snippet}
{#snippet further()}{@render kinds(KIND_GROUPS[3])}{/snippet}
{#snippet kindBrief()}<Icon name={kindIcon(shape!.kind)} size={15} />{/snippet}

{#snippet shadowKinds()}<ChoiceRow label="Shadow" items={SHADOW_CHOICES} selected={choice.shadow!.kind} onpick={pickShadow} />{/snippet}
{#snippet shadowBrief()}{const icon = $derived(SHADOW_CHOICES.find((c) => c.value === choice.shadow!.kind)?.icon)}{#if icon}<Icon name={icon} size={15} />{/if}{/snippet}
{#snippet shadowOffset()}
  <div class="pair">
    <NumberField label="Shadow to the right" detail="How far it lies to the right, or with a minus to the left" value={choice.shadow!.custom!.x} min={-MAX_SHADOW_OFFSET} max={MAX_SHADOW_OFFSET} {...numbered((x) => ({ shadow: { x } }))} />
    <NumberField label="Shadow down" detail="How far it lies down, or with a minus up" value={choice.shadow!.custom!.y} min={-MAX_SHADOW_OFFSET} max={MAX_SHADOW_OFFSET} {...numbered((y) => ({ shadow: { y } }))} />
  </div>
{/snippet}
{#snippet shadowBlur()}
  <NumberField label="Shadow blur" detail="0 for a sharp edge" value={choice.shadow!.custom!.blur} max={MAX_SHADOW_BLUR} {...numbered((blur) => ({ shadow: { blur } }))} />
{/snippet}
{#snippet shadowColor()}
  <ColorChoice label="Shadow colour" more="More shadow colours" items={shadowColors()} value={choice.shadow!.custom!.color} onpick={(color) => onchange(shadowChange(color))} onpreview={preview(shadowChange)} />
{/snippet}
{#snippet shadowSide()}<ChoiceRow label="Side of the shadow" items={SHADOW_SIDES} selected={choice.shadow!.custom!.side} onpick={(side) => onchange({ shadow: { inside: side === "inside" } })} />{/snippet}
{#snippet shadowUnseen()}<span class="follows">Shows once the shape has a fill</span>{/snippet}

{#snippet arcAngles()}
  <div class="angles">
    <NumberField label="Arc start" detail="In degrees from the top, clockwise" value={shape!.arc!.start} max={360} {...numbered((arcStart) => ({ arcStart }))} />
    <span aria-hidden="true">to</span>
    <NumberField label="Arc end" detail="In degrees from the top, clockwise. The same as the start makes a full ring" value={shape!.arc!.end} max={360} {...numbered((arcEnd) => ({ arcEnd }))} />
  </div>
{/snippet}
{#snippet arcHole()}
  <NumberField label="Hole" detail="How much of the radius is empty, in percent" value={inPercent(shape!.arc!.hole!.share)} max={MAX_HOLE * 100} {...numbered((percent) => ({ hole: percent / 100 }))} />
{/snippet}

{#snippet bends()}<ChoiceRow label="Corners of the polygon" items={BENDS} selected={shape!.bends!.value} onpick={(v) => onchange({ smooth: v === "smooth" })} />{/snippet}

{#snippet cornerField()}
  {const all = $derived(shape?.corners ? allCorners(shape.corners) : null)}
  <div class="corners">
    <input
      class="ui-field"
      type="number"
      inputmode="decimal"
      aria-label="Corner radius"
      {@attach tooltip(() => cornersTip("Corner radius"))}
      min="0"
      max={MAX_RADIUS}
      placeholder={all === null ? "Mixed" : ""}
      {@attach numberField({ shown: () => String(all ?? ""), take: allRounded.ontake, preview: allRounded.onpreview })}
    />
    <Button class="ui-icon-btn ui-small" tip={{ label: "Each corner" }} icon="cornersEach" iconSize={15} aria-pressed={eachCorner} onclick={() => (eachCorner = !eachCorner)} />
  </div>
{/snippet}

{#snippet cornerFields()}
  {const corners = $derived(shape?.corners ?? [null, null, null, null])}
  <div class="each" role="group" aria-label="Each corner">
    {#each [0, 1, 3, 2] as i (i)}
      <input
        class="ui-field"
        type="number"
        inputmode="decimal"
        aria-label="{CORNER_NAMES[i]} radius"
        {@attach tooltip(() => cornersTip(`${CORNER_NAMES[i]} radius`))}
        min="0"
        max={MAX_RADIUS}
        placeholder={corners[i] === null ? "Mixed" : ""}
        {@attach numberField({ shown: () => String(corners[i] ?? ""), take: cornerRounded(i).ontake, preview: cornerRounded(i).onpreview })}
      />
    {/each}
  </div>
{/snippet}

{#snippet fillColors()}
  <ColorChoice label="Fill" more="More fills" items={fills()} value={shape!.fill} none={NO_FILL} onpick={(fill) => onchange(fillChange(fill))} onpreview={preview(fillChange)} />
{/snippet}

{#snippet fillBrief()}<span class={["ui-color", swatchLook(shape!.fill)]} style:background={swatchOf(shape!.fill)}></span>{/snippet}
{#snippet fillKinds()}<ChoiceRow label="Plain or gradient" items={FILL_CHOICES} selected={shape!.gradient.kind} onpick={(kind) => regrade({ kind })} />{/snippet}
{#snippet secondColor()}
  <div class="second">
    <ColorChoice label="Second colour" more="More second colours" items={secondColors()} value={shape!.gradient.second!.value} onpick={(color) => onchange(secondChange(color))} onpreview={preview(secondChange)} />
    <Button class="ui-icon-btn ui-small" tip={{ label: "Swap the colours" }} icon="swap" iconSize={14} onclick={() => regrade({ swap: true })} />
  </div>
{/snippet}
{#snippet secondBrief()}{const second = $derived(shape!.gradient.second!.value)}<span class={["ui-color", swatchLook(second)]} style:background={swatchOf(second)}></span>{/snippet}
{#snippet gradientAngle()}
  <NumberField label="Gradient angle" detail="Where the second colour is, in degrees from the top, clockwise" value={shape!.gradient.linear!.angle} max={360} {...numbered((angle) => ({ gradient: { angle } }))} />
{/snippet}
{#snippet gradientCentre()}
  <div class="pair">
    <NumberField label="Gradient centre X" detail="In percent of the width, from the left" value={shape!.gradient.radial!.x} min={-200} max={200} {...numbered((x) => ({ gradient: { centreX: x / 100 } }))} />
    <NumberField label="Gradient centre Y" detail="In percent of the height, from the top" value={shape!.gradient.radial!.y} min={-200} max={200} {...numbered((y) => ({ gradient: { centreY: y / 100 } }))} />
  </div>
{/snippet}
{#snippet gradientReach()}
  <NumberField label="Gradient reach" detail="In percent of the width and the height: 50 goes from the middle to the edges" value={shape!.gradient.radial!.reach} min={1} max={500} {...numbered((reach) => ({ gradient: { reach: reach / 100 } }))} />
{/snippet}

{#snippet widths()}<WidthControl {ids} marks={choice.marks} value={choice.width} onwidth={pickWidth} onpreview={previewWidth} />{/snippet}
{#snippet widthBrief()}<span>{choice.width ?? "Mixed"}</span>{/snippet}

{#snippet outlines()}<ChoiceRow label="Outline style" items={outlineItems} selected={shape!.outline} onpick={(outline) => onchange({ outline })} />{/snippet}
{#snippet outlineBrief()}{#if shape!.outline}<Icon name={shape!.outline === "none" ? "noOutline" : shape!.outline} size={15} />{/if}{/snippet}

{#snippet lineEnds()}<ChoiceRow label="Line ends" items={LINE_END_CHOICES} selected={choice.ends!.value} onpick={(ends) => onchange({ ends })} />{/snippet}

{#snippet dashes()}<ChoiceRow label="Line style" items={DASHES} selected={connector!.dash} onpick={(dash) => onchange({ connector: { dash } })} />{/snippet}
{#snippet dashBrief()}{#if connector!.dash}<Icon name={connector!.dash} size={15} />{/if}{/snippet}
{#snippet routes()}<ChoiceRow label="Route" items={ROUTE_CHOICES} selected={connector!.route} onpick={(route) => onchange({ connector: { route } })} />{/snippet}
{#snippet routeBrief()}{#if connector!.route}<Icon name={routeIcon(connector!.route)} size={15} />{/if}{/snippet}
{#snippet starts()}<ChoiceRow label="Start head" look="fives" items={STARTS} selected={connector!.startHead} onpick={(startHead) => onchange({ connector: { startHead } })} />{/snippet}
{#snippet startBrief()}{#if connector!.startHead && connector!.startHead !== "none"}<Icon name={headIcon("start", connector!.startHead)} size={15} />{/if}{/snippet}
{#snippet places(of: "Start" | "End", on: boolean | null, change: (exact: boolean) => StyleChanges)}
  <ChoiceRow label="{of} stops" items={placesOf(of)} selected={on === null ? null : on ? "place" : "edge"} onpick={(v) => onchange(change(v === "place"))} />
{/snippet}
{#snippet startPlaces()}{@render places("Start", connector!.startExact!.on, (startExact) => ({ startExact }))}{/snippet}
{#snippet endPlaces()}{@render places("End", connector!.endExact!.on, (endExact) => ({ endExact }))}{/snippet}
{#snippet swapping()}
  <Button class="ui-button" tip={{ label: "Swap heads", detail: "The start gets the head of the end, and the end that of the start" }} icon="swap" iconSize={14} text="Swap heads" onclick={() => onswapheads!()} />
{/snippet}
{#snippet ends()}<ChoiceRow label="End head" look="fives" items={ENDS} selected={connector!.endHead} onpick={(endHead) => onchange({ connector: { endHead } })} />{/snippet}
{#snippet endBrief()}{#if connector!.endHead && connector!.endHead !== "none"}<Icon name={headIcon("end", connector!.endHead)} size={15} />{/if}{/snippet}

{#snippet textColorsOfShapes()}
  <div style:--outline-ink={choice.color}>
    <ColorChoice label="Text colour" more="More text colours" items={textColors()} value={shape!.textColor!.value} none={AS_OUTLINE} onpick={(color) => onchange(textChange(color))} onpreview={preview(textChange)} />
  </div>
{/snippet}
{#snippet textColorBrief()}{@render textLetter(shape!.textColor!.value === AS_OUTLINE.value ? choice.color : shape!.textColor!.value)}{/snippet}
{#snippet follows()}<span class="follows">{followingToo}</span>{/snippet}
{#snippet followsBrief()}{@render textLetter(choice.color)}{/snippet}
{#snippet sizeBrief()}<span>{shownSize(size) || "Mixed"}</span>{/snippet}
{#snippet aligns()}<ChoiceRow label="Text alignment" iconSize={15} items={ALIGNS} selected={shape!.text!.align} onpick={(textAlign) => onchange({ textAlign })} />{/snippet}
{#snippet alignBrief()}{const align = $derived(ALIGNS.find((a) => a.value === shape!.text!.align))}{#if align?.icon}<Icon name={align.icon} size={15} />{/if}{/snippet}
{#snippet fits()}<ChoiceRow label="Text fit" items={FITS} selected={shape!.text!.fit} onpick={(textFit) => onchange({ textFit })} />{/snippet}
{#snippet fitBrief()}{#if shape!.text!.fit}<span>{nameOf(FITS, shape!.text!.fit)}</span>{/if}{/snippet}
{#snippet formats()}
  <ChoiceRow label={onNotes ? "Note text" : "Text format"} items={onNotes ? NOTE_MARKDOWN : TEXT_MARKDOWN} selected={format} onpick={(v) => onchange({ markdown: v === "markdown" })} />
{/snippet}

{#snippet formatBrief()}<span>{nameOf(TEXT_MARKDOWN, format)}</span>{/snippet}
{#snippet codeLines()}<ChoiceRow label="Long lines of code" items={CODE_LINES} selected={code} onpick={(v) => onchange({ wrapCode: v === "wrap" })} />{/snippet}

{#if choice.kind && layout === "bar"}
  {#if shape && choice.onlyShapes}
    <ChoiceMenu label="Shape" tip={{ label: "Shape", detail: nameOf(KINDS, shape.kind) }} groups={KIND_GROUPS} selected={shape.kind} onpick={(shapeKind) => onchange({ shapeKind })} triggerClass="ui-icon-btn ui-small menu-btn">
      {#snippet trigger()}<Icon name={kindIcon(shape?.kind ?? null)} size={16} /><Icon name="chevronDown" size={10} />{/snippet}
    </ChoiceMenu>
    <ColorMenu label="Fill" tip={{ label: "Fill", detail: colorName(shape.fill) }} value={shape.fill} none={NO_FILL} onpick={(fill) => onchange(fillChange(fill))} onpreview={preview(fillChange)} triggerClass="ui-icon-btn ui-small menu-btn">
      {#snippet trigger(now)}<span class={["ui-color fill", swatchLook(now)]} style:background={swatchOf(now)}></span><Icon name="chevronDown" size={10} />{/snippet}
    </ColorMenu>
    {#if colorFirst && choice.colors}{@render colorButton()}{/if}
    {#if shape.textColor}
      {const value = $derived(shape.textColor.value)}
      <ColorMenu label="Text colour" tip={{ label: "Text colour", detail: colorName(value) }} {value} none={AS_OUTLINE} onpick={(color) => onchange(textChange(color))} onpreview={preview(textChange)} triggerClass="ui-icon-btn ui-small menu-btn">
        {#snippet trigger(now)}{@render textLetter(now)}<Icon name="chevronDown" size={10} />{/snippet}
      </ColorMenu>
    {/if}
    {#if shape.corners && shape.onlyRects}
      {const all = $derived(allCorners(shape.corners))}
      {const preset = $derived(CORNERS.find((c) => c.value === all))}
      <ChoiceMenu label="Corners" tip={{ label: "Corners", detail: [preset?.name ?? (all === null ? "Mixed" : String(all)), ...(shape.cornersMean ? [LOSES_MEANING] : [])].join(". ") }} items={CORNERS} selected={preset?.value ?? null} onpick={(radius) => onchange({ radius })} triggerClass="ui-icon-btn ui-small menu-btn">
        {#snippet trigger()}<Icon name={preset?.icon ?? "roundrect"} size={16} /><Icon name="chevronDown" size={10} />{/snippet}
      </ChoiceMenu>
    {/if}
    {#if !colorFirst}<span class="ui-divider"></span>{/if}
  {/if}
  {#if connector && choice.onlyConnectors}
    <ChoiceMenu label="Start" tip={{ label: "Start head", detail: nameOf(STARTS, connector.startHead) }} items={STARTS} selected={connector.startHead} onpick={(startHead) => onchange({ connector: { startHead } })} triggerClass="ui-icon-btn ui-small menu-btn">
      {#snippet trigger()}<Icon name={headIcon("start", connector?.startHead ?? null)} size={16} /><Icon name="chevronDown" size={10} />{/snippet}
    </ChoiceMenu>
    <ChoiceMenu label="Route" tip={{ label: "Route", detail: nameOf(ROUTE_CHOICES, connector.route) }} items={ROUTE_CHOICES} selected={connector.route} onpick={(route) => onchange({ connector: { route } })} triggerClass="ui-icon-btn ui-small menu-btn">
      {#snippet trigger()}<Icon name={routeIcon(connector?.route ?? null)} size={16} /><Icon name="chevronDown" size={10} />{/snippet}
    </ChoiceMenu>
    <ChoiceMenu label="End" tip={{ label: "End head", detail: nameOf(ENDS, connector.endHead) }} items={ENDS} selected={connector.endHead} onpick={(endHead) => onchange({ connector: { endHead } })} triggerClass="ui-icon-btn ui-small menu-btn">
      {#snippet trigger()}<Icon name={headIcon("end", connector?.endHead ?? null)} size={16} /><Icon name="chevronDown" size={10} />{/snippet}
    </ChoiceMenu>
    <span class="ui-divider"></span>
  {/if}
  {#if lineMenu}
    {#if !colorFirst && choice.colors}{@render colorButton()}{/if}
  {:else}
    {@render colorSwatches()}
  {/if}
  {#if choice.kind === "line" && choice.widths}
    <span class="ui-divider"></span>
    <WidthMenu {ids} marks={choice.marks} value={choice.width} onwidth={pickWidth} onpreview={previewWidth} />
  {:else if choice.kind === "line" && choice.texts}
    {const size = $derived(choice.texts.size)}
    <span class="ui-divider"></span>
    <TextSizeMenu value={size} onsize={(textSize) => onchange({ textSize })} onpreview={numbered((textSize) => ({ textSize })).onpreview} />
    {#if choice.font}<FontMenu value={choice.font.value} {onchange} {onpreview} />{/if}
  {/if}
{:else if heading}
  <StyleGroups {heading} {rows} {...first && { first }} />
{/if}

<style>
  .corners {
    display: flex;
    align-items: center;
    gap: 4px;
    min-width: 0;
  }

  .second {
    display: flex;
    align-items: center;
    gap: 2px;
    min-width: 0;
  }

  .second > :global(.choice) {
    flex: 1;
    min-width: 0;
  }

  .second > :global(button) {
    flex: none;
  }

  .pair {
    display: flex;
    gap: 6px;
    min-width: 0;
  }

  .angles {
    display: flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
    color: var(--ui-text-2);
    font-size: var(--ui-small);
  }

  .corners input {
    width: 72px;
  }

  .spacing {
    display: flex;
    align-items: center;
    gap: 6px;
  }


  .spacing span {
    color: var(--ui-text-2);
    font-size: var(--ui-small);
  }

  /* The four corners two by two, where they sit on the rectangle. */
  .each {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 4px;
    min-width: 0;
  }

  .each input {
    min-width: 0;
  }

  .follows {
    color: var(--ui-text-2);
    font-size: var(--ui-small);
  }

  /* The line colour: a ring, so that it is not taken for the fill's filled square. */
  .ring {
    width: 16px;
    height: 16px;
    box-sizing: border-box;
    border: 4px solid;
    border-radius: 50%;
  }

  /* Line colours that differ: a neutral dashed ring. */
  .ring.mixed {
    border: 2px dashed var(--ui-text-3);
  }

  /** The colour of a text: a letter over a bar in that colour, which white can be seen in. */
  .letter {
    display: grid;
    justify-items: center;
    width: 16px;
    font: 600 11px/11px system-ui, -apple-system, "Segoe UI", sans-serif;
  }

  .letter::after {
    content: "";
    width: 16px;
    height: 5px;
    box-sizing: border-box;
    border: 1px solid var(--ui-text-3);
    border-radius: 2px;
    background: var(--ink, transparent);
  }

  .letter.mixed::after {
    border-style: dashed;
  }

  :global(.menu-btn) {
    display: flex !important;
    gap: 1px;
    width: auto !important;
    padding: 0 3px !important;
  }
</style>
