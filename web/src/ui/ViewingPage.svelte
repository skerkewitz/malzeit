<script lang="ts">
  // What lies over the board where a finger is the main input: the board's name with "View only", and the
  // zoom (page-layout spec, "The viewing page"; ADR-6J0Z7ER7).
  import ZoomGroup from "./ZoomGroup.svelte";

  let { name, zoom, onreset, onstep }: { name: string; zoom: number; onreset: () => void; onstep: (direction: 1 | -1) => void } = $props();
</script>

<div class="about ui-panel" role="group" aria-label="Board">
  <span class="name">{name}</span>
  <span class="only">View only</span>
</div>
<div class="corner"><ZoomGroup {zoom} {onreset} {onstep} large /></div>

<style>
  .about,
  .corner {
    position: absolute;
    left: 12px;
    /* Two fingers that start here do not zoom the page itself. */
    touch-action: none;
  }

  .about {
    top: 12px;
    display: flex;
    align-items: baseline;
    gap: 10px;
    max-width: calc(100% - 24px);
    padding: 9px 12px;
    font-size: 14px;
  }

  .name {
    overflow: hidden;
    font-weight: 500;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .only {
    flex: none;
    color: var(--ui-text-2);
  }

  .corner {
    bottom: 12px;
  }
</style>
