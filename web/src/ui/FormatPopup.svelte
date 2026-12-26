<script lang="ts">
  // The popup of Format: whether texts are read as Markdown, and what long lines of code do (formatted-text and code-blocks specs).
  import type { Choice } from "./choice";
  import ChoiceRow from "./ChoiceRow.svelte";
  import type { StyleChoice } from "./styleChoice";
  import type { StyleGiver } from "./styleGiver";

  let { choice, notes, give }: { choice: StyleChoice; /** Only notes have the text. */ notes: boolean; give: StyleGiver } = $props();

  const markdown = (formatted: string, typed: string): Choice[] => [
    { value: "markdown", name: "Markdown", detail: formatted },
    { value: "plain", name: "Plain", detail: typed },
  ];
  const OF_TEXTS = markdown("Bold, headings, lists, checkboxes and links", "The text as typed");
  const OF_NOTES = markdown("Bold, lists and checkboxes, aligned left", "The text as typed, centred");
  const CODE_LINES: Choice[] = [
    { value: "wrap", name: "Wrap", detail: "Long lines of code go on below" },
    { value: "cut", name: "Cut off", detail: "Long lines of code end at the edge" },
  ];
  /** The value of a switch, null while the objects differ. */
  const either = (on: boolean | null, yes: string, no: string) => (on === null ? null : on ? yes : no);
</script>

{#if choice.markdown}
  <ChoiceRow label={notes ? "Note text" : "Text format"} items={notes ? OF_NOTES : OF_TEXTS} selected={either(choice.markdown.on, "markdown", "plain")} onpick={(v) => give.change({ markdown: v === "markdown" })} />
{/if}
{#if choice.wrapCode}
  <div class="setting">
    <span class="ui-key">Code</span>
    <ChoiceRow label="Long lines of code" items={CODE_LINES} selected={either(choice.wrapCode.on, "wrap", "cut")} onpick={(v) => give.change({ wrapCode: v === "wrap" })} />
  </div>
{/if}
