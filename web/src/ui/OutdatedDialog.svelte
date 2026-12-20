<script lang="ts">
  // The room uses a newer malzeit than this page (rooms spec, "A room that uses a newer
  // malzeit"; ADR-6HR66APX). The server serves the newer app, so a reload is the way back in.
  import { onMount } from "svelte";

  let { onreload }: { onreload: () => void } = $props();
  let dialog: HTMLDialogElement | undefined = $state();

  onMount(() => dialog?.showModal());
</script>

<dialog bind:this={dialog} aria-labelledby="outdated-title" oncancel={(e) => e.preventDefault()}>
  <h2 id="outdated-title">This room uses a newer malzeit</h2>
  <p>
    Someone in the room has a newer version of malzeit, which can draw things this page cannot. Reload the page to get
    the new version and join again. This browser has kept a copy of the board as you saw it.
  </p>
  <div class="buttons">
    <button type="button" class="primary" onclick={onreload}>Reload</button>
  </div>
</dialog>

<style>
  dialog {
    max-width: 420px;
    padding: 20px 24px;
    border: 1px solid var(--ui-line);
    border-radius: 8px;
    box-shadow: var(--ui-shadow);
    font-size: 14px;
  }

  dialog::backdrop {
    background: var(--ui-backdrop);
  }

  h2 {
    margin: 0 0 8px;
    font-size: 16px;
  }

  p {
    margin: 0 0 16px;
  }

  .buttons {
    display: flex;
    justify-content: flex-end;
  }

  button {
    padding: 6px 14px;
    border: 1px solid var(--ui-accent);
    border-radius: 6px;
    background: var(--ui-accent);
    color: var(--ui-on-color);
    font: inherit;
    cursor: pointer;
  }
</style>
