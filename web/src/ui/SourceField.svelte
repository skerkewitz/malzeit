<script lang="ts">
  // The text box of the source editor with line numbers and colours (mermaid-diagrams spec,
  // "Line numbers in the source editor" and "Colours in the source editor"). The text box is the
  // browser's own and holds the text, the cursor and the undo steps; its letters are transparent,
  // and a layer behind it draws the same text in colour (ADR-6HXBGJKS). Both lie in one grid cell as
  // tall as the text, and the box around them scrolls, so they cannot get out of step. It also suggests what
  // can stand at the cursor ("Suggestions while typing").
  import { tick } from "svelte";
  import type { Rect } from "./placement";
  import { colouredLines, errorLine, lineAt, type Token } from "./sourceLines";
  import type { Suggestions } from "./suggestions";
  import SuggestionList from "./SuggestionList.svelte";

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
  let field: HTMLElement | undefined = $state();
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

  /** The first letter selected and the one behind the last: the same twice for a cursor alone. */
  export function selected(): string {
    return area ? `${area.selectionStart} ${area.selectionEnd}` : "";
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

  /** The open list: its entries, for the text and the cursor they were made for. */
  interface OpenList extends Suggestions {
    source: string;
    offset: number;
    asked: boolean;
    at: Rect;
  }

  const LIST = "source-suggestions";
  let list = $state.raw<OpenList | null>(null);
  /** The list that is still being made, for the cursor at `offset`. What closes a list also drops this one,
   * so that it does not open afterwards. `expected` when the user asked for it or saw the list before it. */
  let making: { offset: number; asked: boolean; expected: boolean } | null = null;

  /** Where the letter at `offset` is drawn, in pixels from the window's corner; null when it is scrolled out
   * of sight. The layer breaks its lines where the text box does. */
  function placeOf(offset: number): Rect | null {
    const before = source.slice(0, offset);
    const line = layer?.children[lineAt(source, offset) - 1];
    if (!line || !field) return null;
    let left = offset - (before.lastIndexOf("\n") + 1);
    const range = document.createRange();
    range.selectNodeContents(line);
    const walk = document.createTreeWalker(line, NodeFilter.SHOW_TEXT);
    let behind = false;
    for (let node = walk.nextNode(); node; node = walk.nextNode()) {
      const length = node.textContent!.length;
      if (left < length) {
        range.setStart(node, left);
        range.setEnd(node, left + 1);
        behind = false;
        break;
      }
      left -= length;
      range.setStart(node, Math.max(0, length - 1));
      range.setEnd(node, length);
      behind = true;
    }
    const letter = range.getClientRects()[0];
    const row = line.getBoundingClientRect();
    const x = letter ? (behind ? letter.right : letter.left) : row.left + parseFloat(getComputedStyle(line).paddingLeft);
    const { y, height } = letter ?? row;
    const frame = field.getBoundingClientRect();
    return y + height <= frame.top || y >= frame.bottom ? null : { x, y, w: 0, h: height };
  }

  /** Opens the list for the cursor's place, or closes it when nothing fits; `tell` says so then. */
  async function openList(asked: boolean, tell = false): Promise<void> {
    if (!area) return;
    const own = { offset: area.selectionEnd, asked, expected: asked || last?.expected === true };
    making = own;
    // The layer has the new text only then.
    await tick();
    if (making !== own) return;
    if (!area || area.selectionStart !== area.selectionEnd) return closeList();
    const colors = await import("./sourceColors").catch(() => null);
    if (making !== own) return;
    if (!colors) return closeList();
    if (asked) await colors.loadLanguages(source);
    if (making !== own) return;
    making = null;
    if (!area) return;
    const offset = area.selectionEnd;
    const found = colors.suggestionsAt(source, offset, asked);
    const at = found.items.length > 0 || tell ? placeOf(found.items[0]?.start ?? offset) : null;
    list = at && { ...found, source, offset, asked, at };
  }

  function closeList(): void {
    list = making = null;
  }

  /** Suggests at the cursor because the user asks for it. */
  export function suggest(): void {
    area?.focus();
    void openList(true, true);
  }

  /** After a key only: pasted and dropped text, a word put together by an input method and a taken
   * suggestion need no list. */
  function suggestAfter(e: InputEvent): void {
    const letter = e.inputType === "insertText" && e.data?.length === 1 && !e.isComposing && !taking;
    const removed = e.inputType.startsWith("deleteContent") && (last !== null || area?.value.trim() === "");
    if (!removed && !(letter && /\S/.test(e.data!))) closeList();
    else void openList(last?.asked === true && (removed || /\w/.test(e.data!)));
  }

  /** The list as it was before the key, open or still being made; the changed text has closed it by the time of
   * `input`. */
  let last: { asked: boolean; expected: boolean } | null = null;
  let taking = false;

  /** Puts an entry into the text as if it was typed, so that the browser's undo takes it back. */
  function take(index: number): void {
    const item = list?.items[index];
    closeList();
    if (!item || !area) return;
    area.focus();
    area.setSelectionRange(item.start, item.end);
    taking = true;
    document.execCommand("insertText", false, item.insert);
    taking = false;
    // Between the brackets, where the rest is typed.
    if (item.insert.endsWith("()")) area.setSelectionRange(area.selectionEnd - 1, area.selectionEnd - 1);
  }

  function onkeydown(e: KeyboardEvent): void {
    if (e.isComposing) return;
    if (e.code === "Space" && e.ctrlKey && !e.altKey && !e.metaKey && !e.shiftKey) {
      e.preventDefault();
      suggest();
      return;
    }
    if (!(list || making?.expected) || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey) return;
    const { items, active } = list ?? { items: [], active: -1 };
    if (e.key === "Escape") closeList();
    else if (!list || items.length === 0) return;
    else if (e.key === "ArrowDown") list = { ...list, active: (active + 1) % items.length };
    else if (e.key === "ArrowUp") list = { ...list, active: active <= 0 ? items.length - 1 : active - 1 };
    else if (e.key === "Tab" || (e.key === "Enter" && active >= 0)) take(Math.max(0, active));
    else return;
    // Escape would close the editor, and the others would act on the text.
    e.preventDefault();
    e.stopPropagation();
  }

  // The list belongs to one text and one place of the cursor.
  $effect(() => {
    // One being made is for the new text.
    if (list && list.source !== source) list = null;
  });

  function scrolled(): void {
    if (!list) return;
    const at = placeOf(list.items[0]?.start ?? list.offset);
    list = at && { ...list, at };
  }

  function selectionChanged(): void {
    if (list && area && (area.selectionStart !== area.selectionEnd || area.selectionEnd !== list.offset) && source === list.source) closeList();
    if (making && area && area.selectionEnd !== making.offset) making = null;
    if (area && document.activeElement === area && cursorLine(area) !== current) void follow();
  }
</script>

<svelte:document onselectionchange={selectionChanged} />
<svelte:window
  onresize={closeList}
  onpointerdown={(e) => {
    if (!(e.target as Element).closest?.(`#${LIST}`)) closeList();
  }}
/>

<div class={["field", { composing }]} bind:this={field} onscroll={scrolled}>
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
      aria-autocomplete="list"
      aria-haspopup="listbox"
      aria-controls={list?.items.length ? LIST : undefined}
      aria-activedescendant={list && list.active >= 0 ? `${LIST}-${list.active}` : undefined}
      onbeforeinput={() => (last = list ? { asked: list.asked, expected: true } : making)}
      oninput={(e) => {
        oninput();
        void follow();
        suggestAfter(e as unknown as InputEvent);
      }}
      {onkeydown}
      onblur={closeList}
      oncompositionstart={() => (composing = true)}
      oncompositionend={() => (composing = false)}
    ></textarea>
  </div>
</div>
{#if list}
  <SuggestionList id={LIST} items={list.items} active={list.active} at={list.at} onpick={take} />
{/if}
<!-- The text box cannot say that a list opened beside it. -->
<p class="heard" aria-live="polite">{list ? (list.items.length === 0 ? "No suggestions here" : `${list.items.length} suggestions, Tab takes ${list.active < 0 ? "the first" : "the marked one"}`) : ""}</p>

<style>
  /* For screen readers alone. */
  .heard {
    position: absolute;
    width: 1px;
    height: 1px;
    margin: 0;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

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
