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
  import { DASH_STYLES, HEAD_SHAPES, MAX_RADIUS, RADII, ROUTES, type ConnectorStyle, type RadiusChange } from "../engine";
  import type { IconName } from "./icons";
  import { COLORS, FILL_COLORS, NOTE_COLORS, OUTLINE_STYLES, SHAPE_KINDS, TEXT_ALIGNS, TEXT_FITS, TEXT_SIZES, type OutlineStyle, type ShapeEntry, type TextAlign, type TextFit } from "../engine";
  import ChoiceMenu, { type Choice } from "./ChoiceMenu.svelte";
  import Icon from "./Icon.svelte";
  import { KEYS } from "./keys";
  import type { StyleChoice } from "./styleChoice";
  import { tooltip } from "./tooltip";
  import WidthControl from "./WidthControl.svelte";
  import WidthMenu from "./WidthMenu.svelte";

  let {
    choice,
    layout,
    colorMenu = false,
    oncolor,
    onwidth,
    onpreview = () => {},
    onkind = () => {},
    onfill = () => {},
    onoutline = () => {},
    onradius = () => {},
    ontextsize = () => {},
    onfit = () => {},
    onalign = () => {},
    onconnector = () => {},
    onmarkdown = () => {},
  }: {
    choice: StyleChoice;
    layout: "bar" | "panel";
    /** Line colours as one button with a menu, for the quick bar; note colours stay swatches. */
    colorMenu?: boolean;
    oncolor: (value: string) => void;
    onwidth: (value: number) => void;
    /** Shows a width on the objects while the width control is dragged; null ends it. */
    onpreview?: (value: number | null) => void;
    onkind?: (value: ShapeEntry) => void;
    /** A fill colour, or null for none. */
    onfill?: (value: string | null) => void;
    onoutline?: (value: OutlineStyle) => void;
    onradius?: (value: RadiusChange) => void;
    ontextsize?: (value: number) => void;
    onfit?: (value: TextFit) => void;
    onalign?: (value: TextAlign) => void;
    onconnector?: (value: Partial<ConnectorStyle>) => void;
    /** Markdown on or off for notes, or for shapes and texts; only the inspector offers it
     * (inspector spec). */
    onmarkdown?: (on: boolean) => void;
  } = $props();

  let connector = $derived(choice.connector);
  /** "hollow-triangle" at the end: "endHollowTriangle". */
  const camel = (s: string) => s.split("-").map((w) => w[0].toUpperCase() + w.slice(1)).join("");
  const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
  const headIcon = (end: "start" | "end", h: string | null) => `${end}${camel(h ?? "none")}` as IconName;
  const routeIcon = (r: string | null) => `route${cap(r ?? "straight")}` as IconName;
  const startChoices: Choice[] = HEAD_SHAPES.map((h) => ({ value: h.value, name: h.name, icon: headIcon("start", h.value) }));
  const endChoices: Choice[] = HEAD_SHAPES.map((h) => ({ value: h.value, name: h.name, icon: headIcon("end", h.value) }));
  const routeChoices: Choice[] = ROUTES.map((r) => ({ value: r.value, name: r.name, icon: routeIcon(r.value) }));
  const sizeChoices: Choice[] = TEXT_SIZES.map((t) => ({ value: String(t.value), name: t.name }));


  /** The tooltips of the Markdown switch for shapes and texts. */
  const FORMATTED = "Bold, headings, lists, checkboxes and links";
  const AS_TYPED = "The text as typed";

  let colors = $derived(choice.kind === "note" ? NOTE_COLORS : COLORS);
  let shape = $derived(choice.shape);

  const kindChoices: Choice[] = SHAPE_KINDS.map((k) => ({ value: k.kind, name: k.name, icon: k.kind, ...(k.kind === "ellipse" ? { key: KEYS.ellipse } : {}) }));
  const fillChoices: Choice[] = [{ value: "none", name: "No fill", swatch: "none" }, ...FILL_COLORS.map((c) => ({ value: c.value, name: c.name, swatch: c.value }))];

  const colorChoices: Choice[] = COLORS.map((c) => ({ value: c.value, name: c.name, swatch: c.value }));
  let lineMenu = $derived(colorMenu && choice.kind === "line");
  /** The line colour follows the fill, in the shapes' group, when there is one. */
  let colorFirst = $derived(lineMenu && !!shape && choice.onlyShapes);

  const pickFill = (value: string) => onfill(value === "none" ? null : value);

  const cornerIcon = (name: string) => `corners${name}` as IconName;
  const radiusChoices: Choice[] = RADII.map((r) => ({ value: String(r.value), name: r.name, icon: cornerIcon(r.name) }));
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
    if (value !== null) onradius(value);
  }

  function setCorner(i: number, field: HTMLInputElement, shown: number | null): void {
    const value = typedRadius(field, shown);
    if (value !== null) onradius([0, 1, 2, 3].map((j) => (j === i ? value : null)));
  }

  /** Keys typed into a number field are the field's; Enter takes the number and gives the keys
   * back to the board. */
  function fieldKey(e: KeyboardEvent & { currentTarget: HTMLInputElement }): void {
    e.stopPropagation();
    if (e.key === "Enter") e.currentTarget.blur();
  }
  const nameOf = (choices: Choice[], value: string | null) => choices.find((c) => c.value === value)?.name ?? "Mixed";
  const kindName = (kind: ShapeEntry | null) => SHAPE_KINDS.find((k) => k.kind === kind)?.name ?? "Mixed";
  const fillName = (fill: string | null) => (fill === null ? "Mixed" : fillChoices.find((c) => c.value === fill)?.name ?? "Other fill");

  // Keeps the focus where it is, so a click on a swatch does not end the text being written
  // through a lost focus.
  const keepFocus = (e: MouseEvent) => e.preventDefault();
</script>

{#snippet swatches()}
  <div class="ui-swatches">
    {#each colors as c (c.value)}
      <button
        type="button"
        class="ui-swatch"
        use:tooltip={{ label: c.name }}
        aria-label={c.name}
        aria-pressed={choice.color === c.value}
        onmousedown={keepFocus}
        onclick={() => oncolor(c.value)}
      >
        <span style:background={c.value}></span>
      </button>
    {/each}
  </div>
{/snippet}

{#snippet colorButton()}
  <ChoiceMenu label="Line colour" tip={{ label: "Line colour", detail: nameOf(colorChoices, choice.color) }} items={colorChoices} selected={choice.color} onpick={oncolor} triggerClass="ui-icon-btn ui-small menu-btn">
    {#snippet trigger()}<span class="ring" class:mixed={choice.color === null} style:border-color={choice.color ?? undefined}></span><Icon name="chevronDown" size={10} />{/snippet}
  </ChoiceMenu>
{/snippet}

{#snippet textSizes(size: number | null)}
  <div class="ui-row style-row">
    <span class="ui-key">Text size</span>
    <div class="ui-segments" role="group" aria-label="Text size">
      {#each TEXT_SIZES as t (t.value)}
        <button type="button" use:tooltip={{ label: t.name }} aria-label="{t.name} text" aria-pressed={size === t.value} onmousedown={keepFocus} onclick={() => ontextsize(t.value)}>
          <span class="size" style:font-size="{t.value / 2.4}px">A</span>
        </button>
      {/each}
    </div>
  </div>
{/snippet}

{#snippet markdownSwitch(name: string, on: boolean | null, formatted: string, typed: string)}
  <div class="ui-row style-row">
    <span class="ui-key">Text</span>
    <div class="ui-segments" role="group" aria-label={name}>
      <button type="button" use:tooltip={{ label: "Markdown", detail: formatted }} aria-label="Markdown" aria-pressed={on === true} onmousedown={keepFocus} onclick={() => onmarkdown(true)}>
        <span class="label">Markdown</span>
      </button>
      <button type="button" use:tooltip={{ label: "Plain", detail: typed }} aria-label="Plain" aria-pressed={on === false} onmousedown={keepFocus} onclick={() => onmarkdown(false)}>
        <span class="label">Plain</span>
      </button>
    </div>
  </div>
{/snippet}

{#snippet fillSwatch(fill: string | null)}
  <span class="fill" class:none={fill === "none"} class:mixed={fill === null} style:background={fill && fill !== "none" ? fill : undefined}></span>
{/snippet}

{#if choice.kind && layout === "bar"}
  {#if shape && choice.onlyShapes}
    <ChoiceMenu label="Shape" tip={{ label: "Shape", detail: kindName(shape.kind) }} items={kindChoices} selected={shape.kind} onpick={(v) => onkind(v as ShapeEntry)} triggerClass="ui-icon-btn ui-small menu-btn">
      {#snippet trigger()}<Icon name={shape?.kind ?? "shapes"} size={16} /><Icon name="chevronDown" size={10} />{/snippet}
    </ChoiceMenu>
    <ChoiceMenu label="Fill" tip={{ label: "Fill", detail: fillName(shape.fill) }} items={fillChoices} selected={shape.fill} onpick={pickFill} triggerClass="ui-icon-btn ui-small menu-btn">
      {#snippet trigger()}{@render fillSwatch(shape?.fill ?? null)}<Icon name="chevronDown" size={10} />{/snippet}
    </ChoiceMenu>
    {#if colorFirst}{@render colorButton()}{/if}
    {#if shape.corners && shape.onlyRects}
      {@const all = allCorners(shape.corners)}
      {@const preset = radiusChoices.find((c) => c.value === String(all))}
      <ChoiceMenu label="Corners" tip={{ label: "Corners", detail: preset?.name ?? (all === null ? "Mixed" : String(all)) }} items={radiusChoices} selected={preset?.value ?? null} onpick={(v) => onradius(Number(v))} triggerClass="ui-icon-btn ui-small menu-btn">
        {#snippet trigger()}<Icon name={preset?.icon ?? "roundrect"} size={16} /><Icon name="chevronDown" size={10} />{/snippet}
      </ChoiceMenu>
    {/if}
    {#if !colorFirst}<span class="ui-divider"></span>{/if}
  {/if}
  {#if connector && choice.onlyConnectors}
    <ChoiceMenu label="Start" tip={{ label: "Start head", detail: nameOf(startChoices, connector.startHead) }} items={startChoices} selected={connector.startHead} onpick={(v) => onconnector({ startHead: v as ConnectorStyle["startHead"] })} triggerClass="ui-icon-btn ui-small menu-btn">
      {#snippet trigger()}<Icon name={headIcon("start", connector?.startHead ?? null)} size={16} /><Icon name="chevronDown" size={10} />{/snippet}
    </ChoiceMenu>
    <ChoiceMenu label="Route" tip={{ label: "Route", detail: nameOf(routeChoices, connector.route) }} items={routeChoices} selected={connector.route} onpick={(v) => onconnector({ route: v as ConnectorStyle["route"] })} triggerClass="ui-icon-btn ui-small menu-btn">
      {#snippet trigger()}<Icon name={routeIcon(connector?.route ?? null)} size={16} /><Icon name="chevronDown" size={10} />{/snippet}
    </ChoiceMenu>
    <ChoiceMenu label="End" tip={{ label: "End head", detail: nameOf(endChoices, connector.endHead) }} items={endChoices} selected={connector.endHead} onpick={(v) => onconnector({ endHead: v as ConnectorStyle["endHead"] })} triggerClass="ui-icon-btn ui-small menu-btn">
      {#snippet trigger()}<Icon name={headIcon("end", connector?.endHead ?? null)} size={16} /><Icon name="chevronDown" size={10} />{/snippet}
    </ChoiceMenu>
    <span class="ui-divider"></span>
  {/if}
  {#if lineMenu}
    {#if !colorFirst}{@render colorButton()}{/if}
  {:else}
    {@render swatches()}
  {/if}
  {#if choice.kind === "line" && choice.widths}
    <span class="ui-divider"></span>
    <WidthMenu value={choice.width} {onwidth} {onpreview} />
  {:else if choice.kind === "line" && choice.texts}
    {@const size = choice.texts.size}
    <span class="ui-divider"></span>
    <ChoiceMenu label="Text size" tip={{ label: "Text size", detail: sizeChoices.find((c) => c.value === String(size))?.name ?? "Mixed" }} items={sizeChoices} selected={size === null ? null : String(size)} onpick={(v) => ontextsize(Number(v))} triggerClass="ui-icon-btn ui-small menu-btn">
      {#snippet trigger()}<span class="size" style:font-size="{(size ?? 24) / 2.4}px">A</span><Icon name="chevronDown" size={10} />{/snippet}
    </ChoiceMenu>
  {/if}
{:else if choice.kind}
  {#if shape}
    <div class="ui-row style-row">
      <span class="ui-key">Shape</span>
      <div class="ui-segments fours" role="group" aria-label="Shape">
        {#each SHAPE_KINDS as k (k.kind)}
          <button type="button" use:tooltip={{ label: k.name, key: k.kind === "ellipse" ? KEYS.ellipse : undefined }} aria-label={k.name} aria-pressed={shape.kind === k.kind} onmousedown={keepFocus} onclick={() => onkind(k.kind)}>
            <Icon name={k.kind} size={15} />
          </button>
        {/each}
      </div>
    </div>
  {/if}
  <div class="ui-row style-row">
    <span class="ui-key">{choice.kind === "note" ? "Fill" : "Colour"}</span>
    {@render swatches()}
  </div>
  {#if choice.kind === "note" && choice.markdown}
    {@render markdownSwitch("Note text", choice.markdown.on, "Bold, lists and checkboxes, aligned left", "The text as typed, centred")}
  {/if}
  {#if choice.kind === "line" && choice.widths}
    <div class="ui-row style-row">
      <span class="ui-key">Width</span>
      <WidthControl value={choice.width} {onwidth} {onpreview} />
    </div>
  {/if}
  {#if choice.texts && !shape?.text}
    {@render textSizes(choice.texts.size)}
  {/if}
  {#if choice.kind === "line" && choice.markdown && !shape}
    {@render markdownSwitch("Text", choice.markdown.on, FORMATTED, AS_TYPED)}
  {/if}
  {#if connector}
    {@const c = connector}
    <div class="ui-row style-row">
      <span class="ui-key">Start</span>
      <div class="ui-segments fours" role="group" aria-label="Start head">
        {#each startChoices as h (h.value)}
          <button type="button" use:tooltip={{ label: h.name }} aria-label="Start: {h.name}" aria-pressed={c.startHead === h.value} onmousedown={keepFocus} onclick={() => onconnector({ startHead: h.value as ConnectorStyle["startHead"] })}>
            <Icon name={h.icon ?? "endNone"} size={16} />
          </button>
        {/each}
      </div>
    </div>
    <div class="ui-row style-row">
      <span class="ui-key">End</span>
      <div class="ui-segments fours" role="group" aria-label="End head">
        {#each endChoices as h (h.value)}
          <button type="button" use:tooltip={{ label: h.name }} aria-label="End: {h.name}" aria-pressed={c.endHead === h.value} onmousedown={keepFocus} onclick={() => onconnector({ endHead: h.value as ConnectorStyle["endHead"] })}>
            <Icon name={h.icon ?? "endNone"} size={16} />
          </button>
        {/each}
      </div>
    </div>
    <div class="ui-row style-row">
      <span class="ui-key">Line</span>
      <div class="ui-segments" role="group" aria-label="Line style">
        {#each DASH_STYLES as d (d.value)}
          <button type="button" use:tooltip={{ label: d.name }} aria-label={d.name} aria-pressed={c.dash === d.value} onmousedown={keepFocus} onclick={() => onconnector({ dash: d.value })}>
            <Icon name={d.value} size={16} />
          </button>
        {/each}
      </div>
    </div>
    <div class="ui-row style-row">
      <span class="ui-key">Route</span>
      <div class="ui-segments" role="group" aria-label="Route">
        {#each routeChoices as r (r.value)}
          <button type="button" use:tooltip={{ label: r.name }} aria-label={r.name} aria-pressed={c.route === r.value} onmousedown={keepFocus} onclick={() => onconnector({ route: r.value as ConnectorStyle["route"] })}>
            <Icon name={r.icon ?? "routeStraight"} size={16} />
          </button>
        {/each}
      </div>
    </div>
  {/if}
  {#if shape}
    <div class="ui-row style-row">
      <span class="ui-key">Outline</span>
      <div class="ui-segments" role="group" aria-label="Outline style">
        {#each OUTLINE_STYLES as o (o.value)}
          <button type="button" use:tooltip={{ label: o.name }} aria-label={o.name} aria-pressed={shape.outline === o.value} onmousedown={keepFocus} onclick={() => onoutline(o.value)}>
            <Icon name={o.value} size={16} />
          </button>
        {/each}
      </div>
    </div>
    {#if shape.corners}
      {@const corners = shape.corners}
      {@const all = allCorners(corners)}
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
          <button type="button" class="ui-icon-btn ui-small" use:tooltip={{ label: "Each corner" }} aria-label="Each corner" aria-pressed={eachCorner} onmousedown={keepFocus} onclick={() => (eachCorner = !eachCorner)}>
            <Icon name="cornersEach" size={15} />
          </button>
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
      <div class="ui-swatches" role="group" aria-label="Fill">
        {#each fillChoices as c (c.value)}
          <button type="button" class="ui-swatch" use:tooltip={{ label: c.name }} aria-label={c.name} aria-pressed={shape.fill === c.value} onmousedown={keepFocus} onclick={() => pickFill(c.value)}>
            {@render fillSwatch(c.value)}
          </button>
        {/each}
      </div>
    </div>
    {#if choice.markdown}
      {@render markdownSwitch("Text", choice.markdown.on, FORMATTED, AS_TYPED)}
    {/if}
    {#if shape.text}
      {@const text = shape.text}
      {@render textSizes(text.size)}
      <div class="ui-row style-row">
        <span class="ui-key">Text align</span>
        <div class="ui-segments" role="group" aria-label="Text alignment">
          {#each TEXT_ALIGNS as a (a.value)}
            <button type="button" use:tooltip={{ label: a.name }} aria-label="Text {a.name.toLowerCase()}" aria-pressed={text.align === a.value} onmousedown={keepFocus} onclick={() => onalign(a.value)}>
              <Icon name={a.value === "left" ? "textLeft" : "textCenter"} size={15} />
            </button>
          {/each}
        </div>
      </div>
      <div class="ui-row style-row">
        <span class="ui-key">Text fit</span>
        <div class="ui-segments" role="group" aria-label="Text fit">
          {#each TEXT_FITS as f (f.value)}
            <button type="button" use:tooltip={{ label: f.name }} aria-label={f.name} aria-pressed={text.fit === f.value} onmousedown={keepFocus} onclick={() => onfit(f.value)}>
              <span class="label">{f.name}</span>
            </button>
          {/each}
        </div>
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

  .style-row .ui-swatches {
    gap: 0;
  }

  .style-row .ui-swatch {
    width: 22px;
  }

  .style-row .ui-segments button {
    min-width: 24px;
    padding: 0 2px;
  }

  /* Eight heads, or eight shapes, do not fit beside their label in one row: two rows of four. */
  .style-row .fours {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    row-gap: 2px;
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

  .fill {
    width: 16px;
    height: 16px;
    border-radius: 4px;
    box-shadow: var(--ui-edge);
  }

  /* No fill: a white swatch crossed out. */
  .fill.none {
    background: linear-gradient(to top right, transparent calc(50% - 1px), var(--ui-error) calc(50% - 1px), var(--ui-error) calc(50% + 1px), transparent calc(50% + 1px)), #fff;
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

  /* Fills that differ: half white, half grey. */
  .fill.mixed {
    background: linear-gradient(to top right, #fff 50%, var(--ui-line) 50%);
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

  .label {
    font: var(--ui-font);
    font-size: var(--ui-small);
    white-space: nowrap;
  }
</style>
