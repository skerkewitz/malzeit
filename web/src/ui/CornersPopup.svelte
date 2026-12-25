<script lang="ts">
  // The popup of Corners (inspector spec, "Corners in the inspector", "Corners of a polygon in the inspector"): the radius of rectangles, for
  // all corners and for each at its corner of a small picture, and whether those of polygons are sharp or smooth.
  import { MAX_RADIUS } from "../engine";
  import type { Choice } from "./choice";
  import ChoiceRow from "./ChoiceRow.svelte";
  import { keyLabel } from "./keys";
  import NumberField from "./NumberField.svelte";
  import type { ShapeChoice } from "./styleChoice";
  import { numbered, type StyleGiver } from "./styleGiver";

  let { shape, give }: { shape: ShapeChoice; give: StyleGiver } = $props();

  const BENDS: Choice[] = [
    { value: "sharp", name: "Sharp", detail: `All corners. ${keyLabel("Alt+click")} on a corner switches that one`, spoken: "All corners sharp" },
    { value: "smooth", name: "Smooth", detail: `The outline curves through all corners. ${keyLabel("Alt+click")} on a corner switches that one`, spoken: "All corners smooth" },
  ];
  const NAMES = ["Top left", "Top right", "Bottom right", "Bottom left"];

  let corners = $derived(shape.corners);
  let all = $derived(corners?.every((c) => c === corners[0]) ? corners[0] : null);
  let detail = $derived(shape.cornersMean ? "Other corners take the meaning away" : `From 0 to ${MAX_RADIUS}`);

  /** A typed radius, kept between 0 and MAX_RADIUS. */
  const radiusOf = (typed: number) => Math.min(MAX_RADIUS, Math.max(0, Math.round(typed * 10) / 10));
  const only = (i: number) => numbered(give, (typed) => ({ radius: [0, 1, 2, 3].map((j) => (j === i ? radiusOf(typed) : null)) }));
  /** How round a corner of the picture is. */
  const drawn = (i: number) => `${Math.min(20, corners?.[i] ?? 0)}px`;
</script>

{#if corners}
  <div class="setting">
    <span class="ui-key">All</span>
    <NumberField label="Corner radius" {detail} value={all} max={MAX_RADIUS} {...numbered(give, (typed) => ({ radius: radiusOf(typed) }))} />
  </div>
  <div class="each" role="group" aria-label="Each corner">
    {#each [0, 1, 3, 2] as i (i)}
      <NumberField label="{NAMES[i]} radius" {detail} value={corners[i]} max={MAX_RADIUS} {...only(i)} />
    {/each}
    <span class="picture" style:border-top-left-radius={drawn(0)} style:border-top-right-radius={drawn(1)} style:border-bottom-right-radius={drawn(2)} style:border-bottom-left-radius={drawn(3)}></span>
  </div>
{/if}
{#if shape.bends}
  <ChoiceRow label="Corners of the polygon" items={BENDS} selected={shape.bends.value} onpick={(v) => give.change({ smooth: v === "smooth" })} />
{/if}

<style>
  .each {
    display: grid;
    grid-template-columns: 58px 1fr 58px;
    gap: 14px 12px;
    align-items: center;
  }

  .each > :global(input) {
    width: 100%;
  }

  .each > :global(input:nth-of-type(even)) {
    grid-column: 3;
  }

  .picture {
    grid-area: 1 / 2 / 3 / 3;
    height: 58px;
    border: 1.5px solid var(--ui-text-2);
  }
</style>
