<script lang="ts">
  // A pinned Details popover: it stays at its place and shows its own image, whatever is
  // selected, with a dashed line to the image that follows it.
  import { untrack } from "svelte";
  import type { Area, Engine, EngineState } from "../engine";
  import ImageDetails from "./ImageDetails.svelte";
  import LinkLine from "./LinkLine.svelte";
  import { followDrawn, grab, keepInside, sameRect, type Point, type Size } from "./placement";

  let {
    engine,
    state: es,
    id,
    at,
    area,
    flash = false,
    onmove,
    onunpin,
  }: {
    engine: Engine;
    state: EngineState;
    id: string;
    at: Point;
    area: Size;
    /** Whether to highlight the popover for a moment. */
    flash?: boolean;
    onmove: (at: Point) => void;
    onunpin: () => void;
  } = $props();

  const WIDTH = 260;
  let height = $state(0);
  let box: Area | null = $state(null);

  $effect(() => {
    const wanted = [id];
    return untrack(() =>
      followDrawn(engine, () => {
        const next = engine.boxOf(wanted);
        if (!sameRect(next, box)) box = next;
      }),
    );
  });

  let image = $derived.by(() => {
    void es;
    return engine.describe([id]).image;
  });
  let place = $derived({ ...keepInside(at, { w: WIDTH, h: height }, area), w: WIDTH, h: height });
</script>

{#if image}
  <LinkLine from={place} to={box} width={area.w} height={area.h} />
  <ImageDetails
    {engine}
    {image}
    x={place.x}
    y={place.y}
    width={WIDTH}
    bind:height
    pinned={true}
    {flash}
    ongrab={(e) => grab(e, place, area, onmove)}
    onpin={onunpin}
    onclose={onunpin}
  />
{/if}
