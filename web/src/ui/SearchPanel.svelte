<script lang="ts">
  // The search on the board (board-search spec): the field, how many hits there are and which is the present one, and the buttons
  // that go to the others. The engine finds, marks and shows them.
  import { onMount } from "svelte";
  import type { Engine, SearchState } from "../engine";
  import Button from "./Button.svelte";
  import Icon from "./Icon.svelte";
  import { KEYS } from "./keys";
  import { takesPlace } from "./overBoard.svelte";
  import type { Rect } from "./placement";

  let { engine, search, at }: { engine: Engine; search: SearchState; at: Rect } = $props();

  let field: HTMLInputElement | undefined = $state();
  const count = $derived(search.hits.length);
  takesPlace(() => at);

  /** Puts the cursor into the field, with its text selected. */
  export function focus(): void {
    field?.focus();
    field?.select();
  }
  onMount(focus);

  /** A press on the board gives the keys back to it; the engine keeps the browser from doing so. */
  function onPress(e: PointerEvent): void {
    if (e.button === 0 && e.target instanceof Element && e.target.closest(".board")) field?.blur();
  }

  function onKey(e: KeyboardEvent): void {
    if (e.isComposing) return;
    if (e.key === "Enter") engine.search.step(e.shiftKey ? -1 : 1);
    else if (e.key === "Escape" && !e.repeat) engine.search.end();
    else return;
    e.preventDefault();
  }
</script>

<svelte:window onpointerdowncapture={onPress} />

<div class="find ui-panel" role="search" aria-label="Find on the board" style:left="{at.x}px" style:top="{at.y}px" style:width="{at.w}px" style:height="{at.h}px">
  <Icon name="search" size={14} />
  <input class="field" aria-label="Find" placeholder="Find on the board" autocomplete="off" spellcheck="false" bind:this={field} oninput={(e) => engine.search.find(e.currentTarget.value)} onkeydown={onKey} />
  <span class="count" aria-live="polite">{count ? `${search.at + 1} of ${count}` : search.text.trim() ? "Not found" : ""}</span>
  <Button class="ui-icon-btn ui-small" tip={{ label: "Hit before", key: "Shift+Enter" }} icon="chevronUp" iconSize={14} disabled={!count} onclick={() => engine.search.step(-1)} />
  <Button class="ui-icon-btn ui-small" tip={{ label: "Next hit", key: "Enter" }} icon="chevronDown" iconSize={14} disabled={!count} onclick={() => engine.search.step(1)} />
  <Button class="ui-icon-btn ui-small" tip={{ label: "Close", key: KEYS.leave }} icon="close" iconSize={14} onclick={() => engine.search.end()} />
</div>

<style>
  .find {
    position: absolute;
    display: flex;
    align-items: center;
    gap: 2px;
    padding: 0 4px 0 10px;
  }

  .field {
    flex: 1;
    min-width: 0;
    height: var(--ui-control);
    padding: 0 6px;
    border: 0;
    background: transparent;
    color: var(--ui-text);
    font: inherit;
    outline: none;
    user-select: text;
  }

  .find:focus-within {
    box-shadow: 0 0 0 1px var(--ui-accent), var(--ui-shadow);
  }

  .count {
    padding: 0 4px;
    color: var(--ui-text-2);
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }
</style>
