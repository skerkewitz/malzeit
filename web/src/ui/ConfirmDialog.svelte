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

<dialog class="ui-dialog" bind:this={dialog} aria-labelledby="confirm-title" oncancel={(e) => { e.preventDefault(); answer(false); }}>
  <h2 id="confirm-title">{title}</h2>
  <p>{text}</p>
  <div class="buttons">
    <button type="button" onclick={() => answer(false)}>Cancel</button>
    <button type="button" class="primary" onclick={() => answer(true)}>{confirm}</button>
  </div>
</dialog>
