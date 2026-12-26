<script lang="ts">
  // The colours, widths and shape controls of a StyleChoice in one row, for the quick bar and the tool option bars; the inspector has its own
  // (StyleRows.svelte). Line colours come with the widths; note colours
  // come alone. Shapes add their kind and fill, as
  // menus, when only shapes are selected, frames their fill, and the corners when only rectangles are (quick-bar
  // spec, "Shapes in the quick bar", "Text colour in the quick bar", "Corners in the quick bar"). The quick bar shows the line
  // colour as one button that opens the palette (`colorMenu`), right after the fill; the tool option bar of the pen and the highlighter
  // shows them side by side (quick-bar spec, "The line colour in the
  // quick bar").
  import { HIGHLIGHT_COLORS, type StyleChanges } from "../engine";
  import ChoiceMenu from "./ChoiceMenu.svelte";
  import ColorChoice from "./ColorChoice.svelte";
  import ColorMenu from "./ColorMenu.svelte";
  import FontMenu from "./FontMenu.svelte";
  import Icon from "./Icon.svelte";
  import type { StyleChoice } from "./styleChoice";
  import { AS_OUTLINE, colorName, CORNERS, ENDS, headIcon, highlightColors, KIND_GROUPS, kindIcon, KINDS, lineColors, nameOf, NO_FILL, noteFills, ROUTE_CHOICES, routeIcon, STARTS, swatchLook, swatchOf } from "./styleLists";
  import TextSizeMenu from "./TextSizeMenu.svelte";
  import WidthMenu from "./WidthMenu.svelte";

  let {
    choice,
    ids,
    colorMenu = false,
    onchange,
    onpreview,
  }: {
    choice: StyleChoice;
    /** The objects it is for; left out for the next ones of a tool. */
    ids?: string[];
    /** The line colour as one button, for the quick bar; note colours stay swatches. */
    colorMenu?: boolean;
    /** What the user picked; with `ids` for these objects, also when others are selected by now. */
    onchange: (changes: StyleChanges, ids?: string[]) => void;
    /** Shows a style on the objects while the width control is dragged or the colour picker is open;
     * null ends it. `ids` as for a change. */
    onpreview: (changes: StyleChanges | null, ids?: string[]) => void;
  } = $props();

  let connector = $derived(choice.connector);
  let shape = $derived(choice.shape);
  let area = $derived(choice.area);
  let onNotes = $derived(choice.kind === "note");
  let colors = $derived(onNotes ? noteFills() : choice.highlights ? highlightColors() : lineColors());
  /** The highlighter's colours have names of their own, and stand first in the quick bar's palette. */
  let row = $derived(choice.highlights ? { name: "Highlighter colours", colors: HIGHLIGHT_COLORS.map((c) => ({ name: `Highlighter ${c.name.toLowerCase()}`, value: c.value })) } : undefined);

  const colorChange = (color: string): StyleChanges => (onNotes ? { noteColor: color } : { color });
  const fillChange = (fill: string): StyleChanges => ({ fill: fill === NO_FILL.value ? null : fill });
  const textChange = (color: string): StyleChanges => ({ textColor: color === AS_OUTLINE.value ? null : color });
  const preview = (change: (value: string) => StyleChanges) => (value: string | null) => onpreview(value === null ? null : change(value));
  const pickWidth = (width: number, ids?: string[]) => onchange({ width }, ids);
  const previewWidth = (width: number | null, ids?: string[]) => onpreview(width === null ? null : { width }, ids);

  let lineMenu = $derived(colorMenu && choice.kind === "line");
  /** The line colour follows the fill, in the shapes' group, when there is one. */
  let colorFirst = $derived(lineMenu && !!shape && choice.onlyShapes);

  /** The radius of all corners, null when the corners or the rectangles differ. */
  const allCorners = (corners: (number | null)[]) => (corners.every((c) => c !== null && c === corners[0]) ? corners[0] : null);
  const LOSES_MEANING = "Other corners take the meaning away";
</script>

{#snippet colorSwatches()}
  <ColorChoice more="More colours" items={colors} value={onNotes ? choice.paper!.value : choice.color} onpick={(color) => onchange(colorChange(color))} onpreview={preview(colorChange)} />
{/snippet}

{#snippet colorButton()}
  <ColorMenu label="Line colour" tip={{ label: "Line colour", detail: colorName(choice.color, choice.highlights ? HIGHLIGHT_COLORS : []) }} value={choice.color} {row} onpick={(color) => onchange({ color })} onpreview={preview(colorChange)} triggerClass="ui-icon-btn ui-small menu-btn">
    {#snippet trigger(now)}<span class={["ring", { mixed: now === null }]} style:border-color={now ?? undefined}></span><Icon name="chevronDown" size={10} />{/snippet}
  </ColorMenu>
{/snippet}

{#snippet textLetter(now: string | null)}
  <span class={["letter", { mixed: now === null }]} style:--ink={now === AS_OUTLINE.value ? (choice.color ?? undefined) : swatchOf(now)}>A</span>
{/snippet}

{#snippet fillButton()}
  {#if area}
    <ColorMenu label="Fill" tip={{ label: "Fill", detail: colorName(area.fill) }} value={area.fill} none={area.canLackFill ? NO_FILL : undefined} onpick={(fill) => onchange(fillChange(fill))} onpreview={preview(fillChange)} triggerClass="ui-icon-btn ui-small menu-btn">
      {#snippet trigger(now)}<span class={["ui-color fill", swatchLook(now)]} style:background={swatchOf(now)}></span><Icon name="chevronDown" size={10} />{/snippet}
    </ColorMenu>
  {/if}
{/snippet}

{#if area?.onlyFrames}
  {@render fillButton()}
{/if}
{#if choice.kind}
  {#if shape && choice.onlyShapes}
    <ChoiceMenu label="Shape" tip={{ label: "Shape", detail: nameOf(KINDS, shape.kind) }} groups={KIND_GROUPS} selected={shape.kind} onpick={(shapeKind) => onchange({ shapeKind })} triggerClass="ui-icon-btn ui-small menu-btn">
      {#snippet trigger()}<Icon name={kindIcon(shape?.kind ?? null)} size={16} /><Icon name="chevronDown" size={10} />{/snippet}
    </ChoiceMenu>
    {@render fillButton()}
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
    <TextSizeMenu value={size} onsize={(textSize) => onchange({ textSize })} onpreview={(textSize) => onpreview(textSize === null ? null : { textSize })} />
    {#if choice.font}<FontMenu value={choice.font.value} {onchange} {onpreview} />{/if}
  {/if}
{/if}

<style>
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
