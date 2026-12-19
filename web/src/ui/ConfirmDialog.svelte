<script lang="ts">
  // A question before something is lost or left: a new board (board-files spec, "Start a new
  // board") or a new room (rooms spec, "Start a new room"). Escape answers no.
  import { onMount } from "svelte";

  let { title, text, confirm, onanswer }: { title: string; text: string; confirm: string; onanswer: (yes: boolean) => void } = $props();
  let dialog: HTMLDialogElement | undefined = $state();

  onMount(() => dialog?.showModal());

  function answer(yes: boolean): void {
    dialog?.close();
    onanswer(yes);
  }
</script>

<dialog bind:this={dialog} aria-labelledby="confirm-title" oncancel={(e) => { e.preventDefault(); answer(false); }}>
  <h2 id="confirm-title">{title}</h2>
  <p>{text}</p>
  <div class="buttons">
    <button type="button" onclick={() => answer(false)}>Cancel</button>
    <button type="button" class="primary" onclick={() => answer(true)}>{confirm}</button>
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
