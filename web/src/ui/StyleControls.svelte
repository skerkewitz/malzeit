<script lang="ts">
  // The colours, widths and shape controls of a StyleChoice, for the quick bar (in one row) and
  // the inspector (a row each, with a label). Line colours come with the widths; note colours
  // come alone. Shapes add their kind, fill and outline style, and on the board their text size
  // and fit and the corners of rectangles; the quick bar shows only the kind and the fill, as
  // menus, when only shapes are selected, and the corners when only rectangles are (quick-bar
  // spec, "Shapes in the quick bar", "Corners in the quick bar"). The quick bar shows the line
  // colours as one button with a menu (`colorMenu`), right after the fill; the pen's row, which
  // shares the bar layout, shows them side by side (quick-bar spec, "The line colour in the
  // quick bar").
  import { MAX_RADIUS, type StyleChanges } from "../engine";
  import Button from "./Button.svelte";
  import type { Choice } from "./choice";
  import ChoiceMenu from "./ChoiceMenu.svelte";
  import ChoiceRow from "./ChoiceRow.svelte";
  import Icon from "./Icon.svelte";
  import type { StyleChoice } from "./styleChoice";
  import { ALIGNS, CORNERS, DASHES, ENDS, FILLS, FITS, headIcon, KIND_GROUPS, kindIcon, KINDS, LINE_COLORS, nameOf, NOTE_FILLS, OUTLINES, ROUTE_CHOICES, routeIcon, SIZES, STARTS } from "./styleLists";
  import WidthControl from "./WidthControl.svelte";
  import WidthMenu from "./WidthMenu.svelte";

  let {
    choice,
    layout,
    colorMenu = false,
    onchange,
    onpreview = () => {},
  }: {
    choice: StyleChoice;
    layout: "bar" | "panel";
    /** Line colours as one button with a menu, for the quick bar; note colours stay swatches. */
    colorMenu?: boolean;
    /** What the user picked. */
    onchange: (changes: StyleChanges) => void;
    /** Shows a width on the objects while the width control is dragged; null ends it. */
    onpreview?: (value: number | null) => void;
  } = $props();

  let connector = $derived(choice.connector);
  let shape = $derived(choice.shape);
  let colors = $derived(choice.kind === "note" ? NOTE_FILLS : LINE_COLORS);

  /** The Markdown switch, and the tooltips it has for shapes and texts. */
  const markdown = (formatted: string, typed: string): Choice[] => [
    { value: "markdown", name: "Markdown", detail: formatted },
    { value: "plain", name: "Plain", detail: typed },
  ];
  const TEXT_MARKDOWN = markdown("Bold, headings, lists, checkboxes and links", "The text as typed");
  const NOTE_MARKDOWN = markdown("Bold, lists and checkboxes, aligned left", "The text as typed, centred");

  let lineMenu = $derived(colorMenu && choice.kind === "line");
  /** The line colour follows the fill, in the shapes' group, when there is one. */
  let colorFirst = $derived(lineMenu && !!shape && choice.onlyShapes);

  const pickFill = (value: string) => onchange({ fill: value === "none" ? null : value });

  const CORNER_NAMES = ["Top left", "Top right", "Bottom right", "Bottom left"];
  /** The radius of all corners, null when the corners or the rectangles differ. */
  const allCorners = (corners: (number | null)[]) => (corners.every((c) => c !== null && c === corners[0]) ? corners[0] : null);
  let eachCorner = $state(false);

  /** The radius typed into `field`, kept between 0 and MAX_RADIUS, or null for what is no number;
   * a field left empty or wrong shows its value again. */
  function typedRadius(field: HTMLInputElement, shown: number | null): number | null {
    const value = field.value.trim() === "" ? NaN : Number(field.value);
    if (!Number.isFinite(value)) {
      field.value = shown === null ? "" : String(shown);
      return null;
    }
    return Math.min(MAX_RADIUS, Math.max(0, Math.round(value * 10) / 10));
  }

  function setAll(field: HTMLInputElement, shown: number | null): void {
    const value = typedRadius(field, shown);
    if (value !== null) onchange({ radius: value });
  }

  function setCorner(i: number, field: HTMLInputElement, shown: number | null): void {
    const value = typedRadius(field, shown);
    if (value !== null) onchange({ radius: [0, 1, 2, 3].map((j) => (j === i ? value : null)) });
  }

  /** Keys typed into a number field are the field's; Enter takes the number and gives the keys
   * back to the board. */
  function fieldKey(e: KeyboardEvent & { currentTarget: HTMLInputElement }): void {
    e.stopPropagation();
    if (e.key === "Enter") e.currentTarget.blur();
  }
  const fillName = (fill: string | null) => (fill === null ? "Mixed" : FILLS.find((c) => c.value === fill)?.name ?? "Other fill");
</script>

{#snippet colorSwatches()}
  <ChoiceRow look="swatches" items={colors} selected={choice.color} onpick={(color) => onchange({ color })} />
{/snippet}

{#snippet colorButton()}
  <ChoiceMenu label="Line colour" tip={{ label: "Line colour", detail: nameOf(LINE_COLORS, choice.color) }} items={LINE_COLORS} selected={choice.color} onpick={(color) => onchange({ color })} triggerClass="ui-icon-btn ui-small menu-btn">
    {#snippet trigger()}<span class={["ring", { mixed: choice.color === null }]} style:border-color={choice.color ?? undefined}></span><Icon name="chevronDown" size={10} />{/snippet}
  </ChoiceMenu>
{/snippet}

{#snippet sizeLetter(size: number)}
  <span class="size" style:font-size="{size / 2.4}px">A</span>
{/snippet}

{#snippet textSizes(size: number | null)}
  <div class="ui-row style-row">
    <span class="ui-key">Text size</span>
    <ChoiceRow label="Text size" items={SIZES} selected={size} onpick={(textSize) => onchange({ textSize })}>
      {#snippet children(t)}{@render sizeLetter(t.value)}{/snippet}
    </ChoiceRow>
  </div>
{/snippet}

{#snippet markdownSwitch(label: string, items: Choice[], on: boolean | null)}
  <div class="ui-row style-row">
    <span class="ui-key">Text</span>
    <ChoiceRow {label} {items} selected={on === null ? null : on ? "markdown" : "plain"} onpick={(v) => onchange({ markdown: v === "markdown" })} />
  </div>
{/snippet}

{#if choice.kind && layout === "bar"}
  {#if shape && choice.onlyShapes}
    <ChoiceMenu label="Shape" tip={{ label: "Shape", detail: nameOf(KINDS, shape.kind) }} groups={KIND_GROUPS} selected={shape.kind} onpick={(shapeKind) => onchange({ shapeKind })} triggerClass="ui-icon-btn ui-small menu-btn">
      {#snippet trigger()}<Icon name={kindIcon(shape?.kind ?? null)} size={16} /><Icon name="chevronDown" size={10} />{/snippet}
    </ChoiceMenu>
    {const fill = $derived(shape.fill)}
    <ChoiceMenu label="Fill" tip={{ label: "Fill", detail: fillName(fill) }} items={FILLS} selected={fill} onpick={pickFill} triggerClass="ui-icon-btn ui-small menu-btn">
      {#snippet trigger()}<span class={["ui-color fill", { "ui-none": fill === "none", "ui-mixed": fill === null }]} style:background={fill && fill !== "none" ? fill : undefined}></span><Icon name="chevronDown" size={10} />{/snippet}
    </ChoiceMenu>
    {#if colorFirst}{@render colorButton()}{/if}
    {#if shape.corners && shape.onlyRects}
      {const all = $derived(allCorners(shape.corners))}
      {const preset = $derived(CORNERS.find((c) => c.value === all))}
      <ChoiceMenu label="Corners" tip={{ label: "Corners", detail: preset?.name ?? (all === null ? "Mixed" : String(all)) }} items={CORNERS} selected={preset?.value ?? null} onpick={(radius) => onchange({ radius })} triggerClass="ui-icon-btn ui-small menu-btn">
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
    {#if !colorFirst}{@render colorButton()}{/if}
  {:else}
    {@render colorSwatches()}
  {/if}
  {#if choice.kind === "line" && choice.widths}
    <span class="ui-divider"></span>
    <WidthMenu value={choice.width} onwidth={(width) => onchange({ width })} {onpreview} />
  {:else if choice.kind === "line" && choice.texts}
    {const size = $derived(choice.texts.size)}
    <span class="ui-divider"></span>
    <ChoiceMenu label="Text size" tip={{ label: "Text size", detail: nameOf(SIZES, size) }} items={SIZES} selected={size} onpick={(textSize) => onchange({ textSize })} triggerClass="ui-icon-btn ui-small menu-btn">
      {#snippet trigger()}{@render sizeLetter(size ?? 24)}<Icon name="chevronDown" size={10} />{/snippet}
    </ChoiceMenu>
  {/if}
{:else if choice.kind}
  {#if shape}
    {#each KIND_GROUPS as group, i (group.name)}
      <div class="ui-row style-row">
        <span class="ui-key">{["Happens", "Exists", "Plain", "More"][i]}</span>
        <ChoiceRow label={group.name} look="fours" iconSize={15} items={group.items} selected={shape.kind} onpick={(shapeKind) => onchange({ shapeKind })} />
      </div>
    {/each}
  {/if}
  <div class="ui-row style-row">
    <span class="ui-key">{choice.kind === "note" ? "Fill" : "Colour"}</span>
    {@render colorSwatches()}
  </div>
  {#if choice.kind === "note" && choice.markdown}
    {@render markdownSwitch("Note text", NOTE_MARKDOWN, choice.markdown.on)}
  {/if}
  {#if choice.kind === "line" && choice.widths}
    <div class="ui-row style-row">
      <span class="ui-key">Width</span>
      <WidthControl value={choice.width} onwidth={(width) => onchange({ width })} {onpreview} />
    </div>
  {/if}
  {#if choice.texts && !shape?.text}
    {@render textSizes(choice.texts.size)}
  {/if}
  {#if choice.kind === "line" && choice.markdown && !shape}
    {@render markdownSwitch("Text", TEXT_MARKDOWN, choice.markdown.on)}
  {/if}
  {#if connector}
    <div class="ui-row style-row">
      <span class="ui-key">Start</span>
      <ChoiceRow label="Start head" look="fours" items={STARTS} selected={connector.startHead} onpick={(startHead) => onchange({ connector: { startHead } })} />
    </div>
    <div class="ui-row style-row">
      <span class="ui-key">End</span>
      <ChoiceRow label="End head" look="fours" items={ENDS} selected={connector.endHead} onpick={(endHead) => onchange({ connector: { endHead } })} />
    </div>
    <div class="ui-row style-row">
      <span class="ui-key">Line</span>
      <ChoiceRow label="Line style" items={DASHES} selected={connector.dash} onpick={(dash) => onchange({ connector: { dash } })} />
    </div>
    <div class="ui-row style-row">
      <span class="ui-key">Route</span>
      <ChoiceRow label="Route" items={ROUTE_CHOICES} selected={connector.route} onpick={(route) => onchange({ connector: { route } })} />
    </div>
  {/if}
  {#if shape}
    <div class="ui-row style-row">
      <span class="ui-key">Outline</span>
      <ChoiceRow label="Outline style" items={OUTLINES} selected={shape.outline} onpick={(outline) => onchange({ outline })} />
    </div>
    {#if shape.corners}
      {const corners = $derived(shape.corners)}
      {const all = $derived(allCorners(corners))}
      <div class="ui-row style-row">
        <span class="ui-key">Corners</span>
        <div class="corners">
          <input
            class="ui-field"
            type="number"
            inputmode="decimal"
            aria-label="Corner radius"
            min="0"
            max={MAX_RADIUS}
            value={all ?? ""}
            placeholder={all === null ? "Mixed" : ""}
            onchange={(e) => setAll(e.currentTarget, all)}
            onkeydown={fieldKey}
          />
          <Button class="ui-icon-btn ui-small" tip={{ label: "Each corner" }} icon="cornersEach" iconSize={15} aria-pressed={eachCorner} onclick={() => (eachCorner = !eachCorner)} />
        </div>
      </div>
      {#if eachCorner}
        <div class="ui-row style-row">
          <span class="ui-key"></span>
          <div class="each" role="group" aria-label="Each corner">
            {#each [0, 1, 3, 2] as i (i)}
              <input
                class="ui-field"
                type="number"
                inputmode="decimal"
                aria-label="{CORNER_NAMES[i]} radius"
                min="0"
                max={MAX_RADIUS}
                value={corners[i] ?? ""}
                placeholder={corners[i] === null ? "Mixed" : ""}
                onchange={(e) => setCorner(i, e.currentTarget, corners[i])}
                onkeydown={fieldKey}
              />
            {/each}
          </div>
        </div>
      {/if}
    {/if}
    <div class="ui-row style-row">
      <span class="ui-key">Fill</span>
      <ChoiceRow label="Fill" look="swatches" items={FILLS} selected={shape.fill} onpick={pickFill} />
    </div>
    {#if choice.markdown}
      {@render markdownSwitch("Text", TEXT_MARKDOWN, choice.markdown.on)}
    {/if}
    {#if shape.text}
      {@render textSizes(shape.text.size)}
      <div class="ui-row style-row">
        <span class="ui-key">Text align</span>
        <ChoiceRow label="Text alignment" iconSize={15} items={ALIGNS} selected={shape.text.align} onpick={(textAlign) => onchange({ textAlign })} />
      </div>
      <div class="ui-row style-row">
        <span class="ui-key">Text fit</span>
        <ChoiceRow label="Text fit" items={FITS} selected={shape.text.fit} onpick={(textFit) => onchange({ textFit })} />
      </div>
    {/if}
  {/if}
{/if}

<style>
  /* The inspector is 240 pixels wide (ADR-6HP8KHFY): the style rows take a narrower label
   * column and slightly narrower buttons than other rows, so that six shapes, seven fills and
   * the three text fits fit beside their labels. */
  .style-row {
    grid-template-columns: 58px 1fr;
  }

  .style-row :global(.ui-swatches) {
    gap: 0;
  }

  .style-row :global(.ui-swatch) {
    width: 22px;
  }

  .style-row :global(.ui-segments button) {
    min-width: 24px;
    padding: 0 2px;
  }

  .corners {
    display: flex;
    align-items: center;
    gap: 4px;
    min-width: 0;
  }

  .corners input {
    width: 72px;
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

  :global(.menu-btn) {
    display: flex !important;
    gap: 1px;
    width: auto !important;
    padding: 0 3px !important;
  }

  .size {
    font-family: system-ui, -apple-system, "Segoe UI", sans-serif;
    font-weight: 600;
    line-height: 1;
  }
</style>
