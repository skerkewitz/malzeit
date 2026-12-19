<script lang="ts">
  // Asks for the screen name before sharing or joining a room, filled in with the name the
  // browser remembers (rooms spec, "Join through the link").
  import { onMount } from "svelte";
  import { MAX_NAME, validName } from "./room";

  let { purpose, initial, onanswer }: { purpose: "share" | "join"; initial: string; onanswer: (name: string | null) => void } = $props();
  let dialog: HTMLDialogElement | undefined = $state();
  let input: HTMLInputElement | undefined = $state();
  let name = $state("");

  onMount(() => {
    name = initial;
    dialog?.showModal();
    input?.select();
  });

  function submit(e: SubmitEvent): void {
    e.preventDefault();
    if (!validName(name)) return;
    dialog?.close();
    onanswer(name);
  }

  function cancel(): void {
    dialog?.close();
    onanswer(null);
  }
</script>

<dialog bind:this={dialog} aria-labelledby="name-title" oncancel={(e) => { e.preventDefault(); cancel(); }}>
  <form onsubmit={submit}>
    <h2 id="name-title">{purpose === "share" ? "Share the board" : "Join the board"}</h2>
    <p>The others in the room see this name next to your pointer.</p>
    <label for="screen-name">Your name</label>
    <input id="screen-name" bind:this={input} bind:value={name} maxlength={MAX_NAME} autocomplete="nickname" spellcheck="false" />
    <div class="buttons">
      <button type="button" onclick={cancel}>Cancel</button>
      <button type="submit" class="primary" disabled={!validName(name)}>{purpose === "share" ? "Share" : "Join"}</button>
    </div>
  </form>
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

  label {
    display: block;
    margin-bottom: 4px;
    font-weight: 600;
  }

  input {
    box-sizing: border-box;
    width: 100%;
    margin-bottom: 16px;
    padding: 6px 8px;
    border: 1px solid var(--ui-edge-strong);
    border-radius: 6px;
    font: inherit;
  }

  button:disabled {
    opacity: 0.5;
    cursor: default;
  }

  .primary {
    border-color: var(--ui-accent);
    background: var(--ui-accent);
    color: var(--ui-on-color);
  }
</style>
