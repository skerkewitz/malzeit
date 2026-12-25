<script lang="ts">
  // The hint bar at the bottom centre, which names keys and what they do: those of the present action (key-hints
  // spec), and those of the mind map editor. A held key looks pressed.
  import { keepFocus } from "./keepFocus";
  import { takesPlace } from "./overBoard.svelte";
  import type { Size } from "./placement";

  let { label, hints, area, solid = false }: {
    label: string;
    hints: readonly { keys: readonly string[]; does: string; held?: boolean }[];
    /** The size of the board's area. */
    area: Size;
    /** Takes presses itself instead of letting them through to the board. */
    solid?: boolean;
  } = $props();

  /** How far it is from the bottom: above the controls at the bottom left, so that it covers none of them
   * in a narrow window. */
  const BOTTOM = 60;
  let w = $state(0);
  let h = $state(0);
  takesPlace(() => ({ x: (area.w - w) / 2, y: area.h - BOTTOM - h, w, h }));
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<div class={["line ui-panel", { solid }]} role="note" aria-label={label} style:bottom="{BOTTOM}px" bind:offsetWidth={w} bind:offsetHeight={h} onmousedown={keepFocus}>
  {#each hints as { keys, does, held } (keys.join())}
    <span class={{ held }}>{#each keys as key (key)}<kbd>{key}</kbd>{" "}{/each}<span class="does">{does}</span></span>{" "}
  {/each}
</div>

<style>
  .line {
    position: absolute;
    left: 50%;
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 4px 14px;
    width: max-content;
    max-width: calc(100% - 24px);
    padding: 7px 12px;
    transform: translateX(-50%);
    pointer-events: none;
  }

  .solid {
    pointer-events: auto;
  }

  kbd {
    padding: 1px 4px;
    border: 1px solid var(--ui-line);
    border-radius: 4px;
    background: var(--ui-field);
    color: var(--ui-text-2);
    font: inherit;
    font-size: var(--ui-small);
  }

  /* Nothing here takes more room than without it, so that the line stays where it is. */
  .held kbd {
    border-color: var(--ui-accent);
    background: var(--ui-accent);
    box-shadow: 0 0 0 1px var(--ui-accent);
    color: var(--ui-on-color);
  }

  .held .does {
    text-decoration: underline;
    text-underline-offset: 3px;
  }
</style>
