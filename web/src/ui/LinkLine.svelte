<script lang="ts">
  // A thin dashed line from a moved or pinned panel to the objects it belongs to.
  import { linkLine, type Rect } from "./placement";

  let { from, to, width, height }: { from: Rect | null; to: Rect | null; width: number; height: number } = $props();

  let line = $derived(from && to && from.w > 0 ? linkLine(from, to) : null);
</script>

{#if line}
  <svg class="link-line" {width} {height} aria-hidden="true">
    <line x1={line[0].x} y1={line[0].y} x2={line[1].x} y2={line[1].y} />
  </svg>
{/if}

<style>
  svg {
    position: absolute;
    top: 0;
    left: 0;
    pointer-events: none;
  }

  line {
    stroke: var(--ui-text-3);
    stroke-width: 1;
    stroke-dasharray: 3 3;
  }
</style>
