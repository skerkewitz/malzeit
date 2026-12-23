<script lang="ts">
  // The text box of the source editor with line numbers and colours (mermaid-diagrams spec,
  // "Line numbers in the source editor" and "Colours in the source editor"). The text box is the
  // browser's own and holds the text, the cursor and the undo steps; its letters are transparent,
  // and a layer behind it draws the same text in colour (ADR-6HXBGJKS). Both lie in one grid cell as
  // tall as the text, and the box around them scrolls, so they cannot get out of step.
  import { tick } from "svelte";
  import { colouredLines, errorLine, lineAt, type Token } from "./sourceLines";

  let {
    value = $bindable(),
    error,
    oninput,
  }: {
    value: string;
    /** Mermaid's error message, whose line is marked. */
    error: string | null;
    oninput: () => void;
  } = $props();

  let area: HTMLTextAreaElement | undefined = $state();
  let layer: HTMLElement | undefined = $state();
  let current = $state(1);
  // An input method shows the word it is putting together inside the text box, underlined; until
  // the word is done the text box shows its own letters.
  let composing = $state(false);
  let tokensOf = $state.raw<((source: string) => readonly Token[]) | null>(null);

  // The text box counts every kind of line break as one character.
  const source = $derived(value.replace(/\r\n?/g, "\n"));
  const lines = $derived(colouredLines(source, tokensOf?.(source) ?? []));
  const wrong = $derived(errorLine(error));

  // Colours come when the language is there; until then, and if it cannot be loaded, the text is
  // plain. A new function makes `lines` ask again, so it is set only after a language arrived.
  $effect(() => {
    const wanted = source;
    void import("./sourceColors").then(
      async (colors) => {
        // Also when an editor opened before has loaded them all.
        if ((await colors.loadLanguages(wanted)) || !tokensOf) tokensOf = (text) => colors.tokensOf(text);
      },
      () => {},
    );
  });

  export function focus(): void {
    area?.focus();
  }

  /** Puts the cursor before the letter at `offset` and shows its line. */
  export function placeCursor(offset: number): void {
    area?.focus();
    area?.setSelectionRange(offset, offset);
    void follow();
  }

  /** Puts the cursor behind the last letter. */
  export function focusEnd(): void {
    placeCursor(source.length);
  }

  function cursorLine(box: HTMLTextAreaElement): number {
    return lineAt(box.value, box.selectionDirection === "backward" ? box.selectionStart : box.selectionEnd);
  }

  /** Marks the cursor's line and keeps it in sight: the browser scrolls before the layer has
   * grown by a new line. */
  async function follow(): Promise<void> {
    if (!area) return;
    current = cursorLine(area);
    await tick();
    layer?.children[current - 1]?.scrollIntoView({ block: "nearest" });
  }

  function selectionChanged(): void {
    if (area && document.activeElement === area && cursorLine(area) !== current) void follow();
  }
</script>

<svelte:document onselectionchange={selectionChanged} />

<div class={["field", { composing }]}>
  <div class="page" style:--digits={Math.max(2, String(lines.length).length)}>
    <div class="layer" aria-hidden="true" bind:this={layer}>
      {#each lines as pieces, i}
        <div class={["line", { current: current === i + 1, wrong: wrong === i + 1 }]} data-line={i + 1}>{#each pieces as { text, color }}<span class={color}>{text}</span>{/each}</div>
      {/each}
    </div>
    <textarea
      bind:this={area}
      aria-label="Mermaid source"
      rows="1"
      spellcheck="false"
      bind:value
      oninput={() => {
        oninput();
        void follow();
      }}
      oncompositionstart={() => (composing = true)}
      oncompositionend={() => (composing = false)}
    ></textarea>
  </div>
</div>

<style>
  .field {
    flex: 1;
    min-height: 0;
    overflow: auto;
    border: 1px solid var(--ui-edge-strong);
    border-radius: 6px;
    font: 13px/1.4 var(--ui-mono);
  }

  .field:focus-within {
    border-color: var(--ui-accent);
  }

  .page {
    --numbers: calc(var(--digits) * 1ch + 22px);
    display: grid;
    min-height: 100%;
  }

  /* Whatever decides where a line breaks is the same in the layer and the text box. */
  .layer,
  textarea {
    grid-area: 1 / 1;
    box-sizing: border-box;
    min-width: 0;
    margin: 0;
    font: inherit;
    font-variant-ligatures: none;
    letter-spacing: normal;
    tab-size: 8;
    white-space: pre-wrap;
    overflow-wrap: break-word;
  }

  .layer {
    padding: 8px 0;
    color: var(--ui-text);
  }

  .line {
    position: relative;
    min-height: 1.4em;
    padding: 0 8px 0 var(--numbers);
    scroll-margin: 8px;
  }

  .line::before {
    content: attr(data-line);
    position: absolute;
    left: 0;
    width: calc(var(--numbers) - 14px);
    color: var(--ui-text-2);
    text-align: right;
  }

  .line.current {
    background: var(--ui-hover);
  }

  .line.current::before {
    color: var(--ui-text);
  }

  .line.wrong {
    background: var(--ui-error-soft);
  }

  .line.wrong::before {
    color: var(--ui-error);
    font-weight: 700;
  }

  /* Positioned as the lines are, so that it lies above them and takes the pointer. */
  textarea {
    position: relative;
    height: 100%;
    padding: 8px 8px 8px var(--numbers);
    overflow: hidden;
    border: 0;
    outline: none;
    background: transparent;
    color: transparent;
    caret-color: var(--ui-text);
    resize: none;
    forced-color-adjust: none;
  }

  textarea::selection {
    background: var(--ui-selected-text);
    color: transparent;
  }

  .composing textarea {
    color: var(--ui-text);
  }

  .composing .line span {
    visibility: hidden;
  }

  .keyword {
    color: var(--code-keyword);
  }

  .name {
    color: var(--code-name);
  }

  .text {
    color: var(--code-text);
  }

  .arrow {
    color: var(--code-arrow);
  }

  .bracket {
    color: var(--code-bracket);
  }

  .number {
    color: var(--code-number);
  }

  .comment {
    color: var(--ui-text-2);
    font-style: italic;
  }

  /* With the system's own colours, as in Windows' contrast themes, the text box stays the
     see-through one of the two. */
  @media (forced-colors: active) {
    textarea {
      caret-color: CanvasText;
    }
  }
</style>
