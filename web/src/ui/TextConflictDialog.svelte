<script lang="ts">
  // The question when a text the user finished would replace a text someone else wrote while it
  // was open (shared-board spec, "Asked before a text is replaced"). Escape keeps both, the one
  // answer that loses nothing.
  import { onMount } from "svelte";
  import type { TextConflict } from "../engine";

  let { conflict, onanswer }: { conflict: TextConflict; onanswer: (keep: "mine" | "theirs" | "both") => void } = $props();
  let dialog: HTMLDialogElement | undefined = $state();
  const who = $derived(conflict.by ?? "Someone");
  const whose = $derived(conflict.by ? `${conflict.by}'s` : "theirs");

  onMount(() => dialog?.showModal());

  function answer(keep: "mine" | "theirs" | "both"): void {
    dialog?.close();
    onanswer(keep);
  }
</script>

<dialog class="ui-dialog" bind:this={dialog} aria-labelledby="conflict-title" oncancel={(e) => { e.preventDefault(); answer("both"); }}>
  <h2 id="conflict-title">{who} changed this text</h2>
  <p>{who} changed the text while you were writing. Which one should stay?</p>
  <dl>
    <dt>Yours</dt>
    <dd class="mine">{conflict.mine || "(empty)"}</dd>
    <dt>{who}</dt>
    <dd class="theirs">{conflict.theirs || "(empty)"}</dd>
  </dl>
  <div class="buttons">
    <button type="button" onclick={() => answer("theirs")}>Keep {whose}</button>
    <button type="button" onclick={() => answer("mine")}>Keep mine</button>
    <button type="button" class="primary" onclick={() => answer("both")}>Keep both</button>
  </div>
</dialog>

<style>
  dl {
    margin: 0 0 16px;
  }

  dt {
    font-weight: 600;
  }

  dd {
    max-height: 6em;
    margin: 2px 0 8px;
    padding: 4px 8px;
    overflow: auto;
    border: 1px solid var(--ui-line);
    border-radius: 4px;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
</style>
