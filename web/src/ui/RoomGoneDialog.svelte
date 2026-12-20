<script lang="ts">
  // The room of the link is not on the server (rooms spec, "A room that is gone").
  import { onMount } from "svelte";

  let { hasCopy, onanswer }: { hasCopy: boolean; onanswer: (answer: "share" | "own") => void } = $props();
  let dialog: HTMLDialogElement | undefined = $state();

  onMount(() => dialog?.showModal());

  function answer(choice: "share" | "own"): void {
    dialog?.close();
    onanswer(choice);
  }
</script>

<dialog bind:this={dialog} aria-labelledby="gone-title" oncancel={(e) => { e.preventDefault(); answer("own"); }}>
  <h2 id="gone-title">The room is gone</h2>
  <p>
    The server does not know this room. It may have been restarted, or nobody was in the room for too long.
    {#if hasCopy}This browser kept a copy of the room's board, which you can share as a new room.{/if}
  </p>
  <div class="buttons">
    <button type="button" class:primary={!hasCopy} onclick={() => answer("own")}>Go to my board</button>
    {#if hasCopy}
      <button type="button" class="primary" onclick={() => answer("share")}>Share the copy</button>
    {/if}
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
    gap: 8px;
  }

  button {
    padding: 6px 14px;
    border: 1px solid var(--ui-edge-strong);
    border-radius: 6px;
    background: var(--ui-surface);
    font: inherit;
    cursor: pointer;
  }

  .primary {
    border-color: var(--ui-accent);
    background: var(--ui-accent);
    color: var(--ui-on-color);
  }
</style>
