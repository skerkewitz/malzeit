<script lang="ts">
  // The menu beside the inspector's heading with the first characters of an object's ID, to name it to somebody or to a coding agent
  // (inspector spec, "The short ID"), and a link to it ("Copy a link to an object"). A click copies them. Whoever shows it makes a new one for each object, so that
  // "Copied" never stands for another.
  import { SHORT_ID } from "../engine";
  import { copyPlain, copyText } from "./copy";
  import Button from "./Button.svelte";
  import { ownKeys } from "./keepFocus";
  import Popup from "./Popup.svelte";

  let { id, link }: { id: string; /** The link to the object as Markdown, if its ID can be in one. */ link: string | null } = $props();

  /** How long "Copied" takes the place of the ID, in milliseconds. */
  const COPIED_TIME = 1500;

  let short = $derived(id.slice(0, SHORT_ID));
  let copied: "id" | "link" | null = $state(null);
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
    say("id");
  }

  function copyLink(text: string): void {
    copyPlain(text);
    say("link");
  }

  function say(what: "id" | "link"): void {
    copied = what;
    clearTimeout(timer);
    timer = setTimeout(() => (copied = null), COPIED_TIME);
  }

  $effect(() => () => clearTimeout(timer));
</script>

<span class="id">
  <Popup label="About this object" align="right" floating>
    {#snippet button(opener)}
      <Button {...opener} class="ui-icon-btn ui-small dots" tip={{ label: "About this object" }} icon="more" iconSize={14} onkeydown={ownKeys} />
    {/snippet}
    <Button role="menuitem" tip={{ label: "Copy the ID", detail: "Names this object to a coding agent" }} name="Copy the ID {short}" onclick={copy} onkeydown={ownKeys}>Copy the ID<code>{copied === "id" ? "Copied" : short}</code></Button>
    {#if link}
      <Button role="menuitem" tip={{ label: "Copy link", detail: "Paste it into a text to lead here" }} name="Copy link" onclick={() => copyLink(link)} onkeydown={ownKeys}>Copy link<code>{copied === "link" ? "Copied" : ""}</code></Button>
    {/if}
  </Popup>
  <input bind:this={field} value={short} readonly tabindex="-1" aria-hidden="true" />
  <!-- No role="status": it stands in the inspector all the time, beside the messages that have that role. -->
  <span class="ui-unseen" aria-live="polite">{copied ? "Copied" : ""}</span>
</span>

<style>
  .id {
    position: relative;
    flex: none;
    margin: -4px 0;
  }

  .id :global(.dots) {
    color: var(--ui-text-2);
  }

  code {
    min-width: 58px;
    margin-left: auto;
    padding-left: 12px;
    color: var(--ui-text-2);
    font: var(--ui-small) / 1.35 var(--ui-mono);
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
