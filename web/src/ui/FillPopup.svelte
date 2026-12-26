<script lang="ts">
  // The popup of Fill (inspector spec, "Gradients in the inspector", "The two colours of a gradient"): none, one colour or a gradient, whose
  // two ends are coloured one at a time.
  import { FILL_COLORS, type FillKind, type StyleChanges } from "../engine";
  import Button from "./Button.svelte";
  import type { Choice } from "./choice";
  import ColorPopup from "./ColorPopup.svelte";
  import NumberField from "./NumberField.svelte";
  import type { AreaChoice } from "./styleChoice";
  import { coloured, numbered, type StyleGiver } from "./styleGiver";
  import { colorName, FILL_CHOICES, fills, isColor, nearAccent, NO_FILL, secondColors, swatchOf } from "./styleLists";

  let { area, give }: { area: AreaChoice; give: StyleGiver } = $props();

  let kinds = $derived<Choice[]>([{ value: "none", name: "None", detail: "The board shows through", spoken: NO_FILL.name, ...(!area.canLackFill && { off: "Nothing of the frame would be left to see: it has no outline" }) }, ...FILL_CHOICES]);

  let gradient = $derived(area.gradient);
  let graded = $derived(gradient.kind === "linear" || gradient.kind === "radial");
  /** The end that gets the colours. */
  let end = $state<"first" | "second">("second");
  let onSecond = $derived(graded && end === "second");
  let second = $derived(gradient.second?.value ?? null);
  let first = $derived(area.fill);

  function pickKind(kind: string): void {
    if (kind === "none") give.change({ fill: null });
    else if (kind === "plain" && gradient.kind === "none") give.change({ fill: FILL_COLORS[0].value });
    else {
      if (!graded) end = "second";
      give.change({ gradient: { kind: kind as FillKind } });
    }
  }

  /** Where the kinds differ, a colour makes all fills plain. */
  const colorChange = (color: string): StyleChanges => (onSecond ? { gradient: { second: color } } : gradient.kind === null ? { fill: color, gradient: { kind: "plain" } } : { fill: color });

  const css = $derived(gradient.kind === "radial" ? "radial-gradient" : "linear-gradient");
  const ground = $derived(first && second ? (css === "radial-gradient" ? `radial-gradient(circle at 0 50%, ${first}, ${second})` : `linear-gradient(to right, ${first}, ${second})`) : undefined);
</script>

{#snippet stop(which: "first" | "second", color: string | null)}
  <Button
    class={["stop", { "ui-near": isColor(color) && nearAccent(color) }]}
    tip={{ label: which === "first" ? "First colour" : "Second colour", detail: colorName(color) }}
    name={which === "first" ? "Set the first colour" : "Set the second colour"}
    aria-pressed={graded && end === which}
    onclick={() => (end = which)}><span style:background={swatchOf(color)}></span></Button
  >
{/snippet}

{#snippet bar()}
  <div class="bar" role="group" aria-label="Colours of the gradient">
    {@render stop("first", first)}
    <span class="ground" style:background={ground}></span>
    {@render stop("second", second)}
    <Button class="ui-icon-btn ui-small" tip={{ label: "Swap the colours" }} icon="swap" iconSize={14} onclick={() => give.change({ gradient: { swap: true } })} />
  </div>
{/snippet}

{#snippet numbers()}
  {#if gradient.kind === "linear" && gradient.linear}
    <div class="setting">
      <span class="ui-key">Angle</span>
      <NumberField label="Gradient angle" detail="Where the second colour is, in degrees from the top, clockwise" value={gradient.linear.angle} max={360} {...numbered(give, (angle) => ({ gradient: { angle } }))} />
    </div>
  {:else if gradient.kind === "radial" && gradient.radial}
    <div class="setting">
      <span class="ui-key">Centre</span>
      <div class="pair">
        <NumberField label="Gradient centre X" detail="In percent of the width, from the left" value={gradient.radial.x} min={-200} max={200} {...numbered(give, (x) => ({ gradient: { centreX: x / 100 } }))} />
        <NumberField label="Gradient centre Y" detail="In percent of the height, from the top" value={gradient.radial.y} min={-200} max={200} {...numbered(give, (y) => ({ gradient: { centreY: y / 100 } }))} />
      </div>
    </div>
    <div class="setting">
      <span class="ui-key">Reach</span>
      <NumberField label="Gradient reach" detail="In percent of the width and the height: 50 goes from the middle to the edges" value={gradient.radial.reach} min={1} max={500} {...numbered(give, (reach) => ({ gradient: { reach: reach / 100 } }))} />
    </div>
  {/if}
{/snippet}

<ColorPopup
  label={onSecond ? "Second colour" : "Fill"}
  of={onSecond ? "second" : "first"}
  items={onSecond ? secondColors() : fills().filter((c) => isColor(String(c.value)))}
  value={gradient.kind === "none" ? NO_FILL.value : onSecond ? second : first === NO_FILL.value ? null : first}
  kinds={{ label: "Plain or gradient", items: kinds, selected: gradient.kind, onpick: pickKind }}
  between={graded ? bar : undefined}
  after={graded ? numbers : undefined}
  {...coloured(give, colorChange)}
/>

<style>
  .bar {
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .ground {
    flex: 1;
    height: 12px;
    border-radius: 6px;
    box-shadow: var(--ui-edge);
  }

  .bar :global(.stop) {
    flex: none;
    width: 22px;
    height: 22px;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: none;
    cursor: pointer;
  }

  .bar :global(.stop span) {
    display: block;
    width: 22px;
    height: 22px;
    border-radius: 50%;
    box-shadow: var(--ui-edge);
  }

  .bar :global(.stop[aria-pressed="true"] span) {
    box-shadow: inset 0 0 0 3px var(--ui-accent);
  }

  .bar :global(.stop.ui-near[aria-pressed="true"] span) {
    box-shadow:
      inset 0 0 0 3px var(--ui-accent),
      inset 0 0 0 4.5px #fff;
  }
</style>
