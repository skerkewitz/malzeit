<script lang="ts">
  // The first characters of an object's ID, to name it to somebody or to a coding agent (inspector spec,
  // "The short ID"). A click copies them. Whoever shows it makes a new one for each object, so that
  // "Copied" never stands for another.
  import { copyText } from "./copy";
  import Button from "./Button.svelte";
  import { ownKeys } from "./keepFocus";

  let { id }: { id: string } = $props();

  /** As many as the tool for coding agents is told that people use (agent/malzeit-room/SKILL.md). */
  const SHOWN = 8;
  /** How long "Copied" takes the place of the ID, in milliseconds. */
  const COPIED_TIME = 1500;

  let short = $derived(id.slice(0, SHOWN));
  let copied = $state(false);
  let timer: ReturnType<typeof setTimeout> | undefined;
  let field: HTMLInputElement | undefined = $state();

  async function copy(): Promise<void> {
    const before = document.activeElement;
    await copyText(short, field!);
    // Without the clipboard's interface the hidden field was selected; the keys are the board's again.
    if (document.activeElement === field) {
      field!.blur();
      if (before instanceof HTMLElement) before.focus();
    }
    copied = true;
    clearTimeout(timer);
    timer = setTimeout(() => (copied = false), COPIED_TIME);
  }

  $effect(() => () => clearTimeout(timer));
</script>

<span class="id">
  <Button tip={{ label: "Copy the ID", detail: "Names this object to a coding agent" }} name="Copy the ID {short}" onclick={copy} onkeydown={ownKeys}>{copied ? "Copied" : short}</Button>
  <input bind:this={field} value={short} readonly tabindex="-1" aria-hidden="true" />
  <!-- No role="status": it stands in the inspector all the time, beside the messages that have that role. -->
  <span class="ui-unseen" aria-live="polite">{copied ? "Copied" : ""}</span>
</span>

<style>
  .id {
    position: relative;
    flex: none;
  }

  .id :global(button) {
    min-width: 62px;
    padding: 2px 4px;
    border: 0;
    border-radius: 4px;
    background: none;
    color: var(--ui-text-2);
    font: var(--ui-small) / 1.35 var(--ui-mono);
    cursor: pointer;
  }

  .id :global(button:hover) {
    background: var(--ui-hover);
  }

  /* There only to be selected and copied. */
  input {
    position: absolute;
    inset: 0;
    width: 100%;
    border: 0;
    opacity: 0;
    pointer-events: none;
  }
</style>
