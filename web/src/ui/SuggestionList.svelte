<script lang="ts">
  // The list of suggestions at the cursor of the source editor (mermaid-diagrams spec, "Suggestions while
  // typing"). It only shows them: the text box keeps the focus and the keys (SourceField.svelte).
  import { keepInside, MARGIN, type Rect } from "./placement";
  import type { Suggestion } from "./suggestions";

  let {
    id,
    items,
    active,
    at,
    onpick,
  }: {
    id: string;
    items: readonly Suggestion[];
    /** The marked entry, or -1. */
    active: number;
    /** The line's piece the list belongs to, in pixels from the window's top left corner. */
    at: Rect;
    onpick: (index: number) => void;
  } = $props();

  let box: HTMLElement | undefined = $state();

  // Below the line, above it when there is more room, and always inside the window.
  $effect(() => {
    if (!box || !items) return;
    const window_ = { w: window.innerWidth, h: window.innerHeight };
    const below = window_.h - at.y - at.h - MARGIN;
    const above = at.y - MARGIN;
    box.style.maxHeight = "";
    const wanted = box.offsetHeight;
    const up = wanted > below && above > below;
    box.style.maxHeight = `${Math.min(240, up ? above : below)}px`;
    const place = keepInside({ x: at.x, y: up ? at.y - box.offsetHeight : at.y + at.h }, { w: box.offsetWidth, h: box.offsetHeight }, window_);
    box.style.left = `${place.x}px`;
    box.style.top = `${place.y}px`;
  });

  $effect(() => {
    if (items && active >= 0) box?.children[active]?.scrollIntoView({ block: "nearest" });
  });
</script>

{#if items.length > 0}
  <div class="suggestions" role="listbox" {id} aria-label="Suggestions" bind:this={box}>
    {#each items as item, i}
      <!-- The keys go to the text box, which has the focus. -->
      <!-- svelte-ignore a11y_click_events_have_key_events -->
      <div
        class="suggestion"
        role="option"
        tabindex="-1"
        id="{id}-{i}"
        aria-selected={i === active}
        onpointerdown={(e) => e.preventDefault()}
        onmousedown={(e) => e.preventDefault()}
        onclick={() => onpick(i)}
      >
        <span class="label">{item.label}</span>
        <span class="about">{item.about}</span>
      </div>
    {/each}
  </div>
{:else}
  <p class="suggestions none" bind:this={box}>No suggestions here</p>
{/if}

<style>
  .suggestions {
    position: fixed;
    z-index: 1;
    box-sizing: border-box;
    width: max-content;
    min-width: 160px;
    max-width: min(420px, calc(100vw - 16px));
    max-height: 240px;
    margin: 0;
    overflow: hidden auto;
    padding: 4px;
    border-radius: var(--ui-radius);
    background: var(--ui-surface);
    box-shadow: var(--ui-shadow);
    color: var(--ui-text);
    font: 13px/1.4 var(--ui-mono);
  }

  .none {
    padding: 6px 10px;
    color: var(--ui-text-2);
    font-family: inherit;
  }

  .suggestion {
    display: flex;
    gap: 12px;
    align-items: baseline;
    padding: 3px 6px;
    border-radius: 4px;
    cursor: pointer;
  }

  .suggestion:hover {
    background: var(--ui-hover);
  }

  .suggestion[aria-selected="true"] {
    background: var(--ui-accent-soft);
    outline: 1px solid transparent;
  }

  .label {
    flex: none;
    max-width: 60%;
    overflow-wrap: anywhere;
  }

  /* One line each; the marked entry shows all of it. */
  .about {
    min-width: 0;
    overflow: hidden;
    color: var(--ui-text-2);
    font: 12px/1.4 system-ui, -apple-system, "Segoe UI", sans-serif;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .suggestion[aria-selected="true"] .about {
    white-space: normal;
    overflow-wrap: anywhere;
  }
</style>
