<script lang="ts">
  // Asks for the screen name before sharing or joining a room, filled in with the name the
  // browser remembers (rooms spec, "Join through the link").
  import { onMount } from "svelte";
  import { MAX_NAME, validName } from "../room/requests";
  import Dialog from "./Dialog.svelte";

  let { purpose, initial, onanswer }: { purpose: "share" | "join"; initial: string; onanswer: (name: string | null) => void } = $props();
  let input: HTMLInputElement | undefined = $state();
  let name = $state("");

  onMount(() => {
    name = initial;
    input?.select();
  });
</script>

<Dialog title={purpose === "share" ? "Share the board" : "Join the board"} onescape={null} {onanswer}>
  {#snippet children(answer)}
    <form
      onsubmit={(e) => {
        e.preventDefault();
        if (validName(name)) answer(name);
      }}
    >
      <p>The others in the room see this name next to your pointer.</p>
      <label for="screen-name">Your name</label>
      <input id="screen-name" bind:this={input} bind:value={name} maxlength={MAX_NAME} autocomplete="nickname" spellcheck="false" />
      <div class="buttons">
        <button type="button" onclick={() => answer(null)}>Cancel</button>
        <button type="submit" class="primary" disabled={!validName(name)}>{purpose === "share" ? "Share" : "Join"}</button>
      </div>
    </form>
  {/snippet}
</Dialog>

<style>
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

  /* An iPhone zooms the page into a field with smaller text, and leaves it so. */
  @media (pointer: coarse) {
    input {
      font-size: 16px;
    }
  }
</style>
