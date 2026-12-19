<script lang="ts" module>
  /** The inspector's width open and collapsed, in pixels; the board takes the rest. */
  export const INSPECTOR_WIDTH = 280;
  export const INSPECTOR_STRIP = 28;

  const COLLAPSED_KEY = "malzeit.inspector";

  /** Whether the inspector was collapsed on the last visit (inspector spec). */
  export function loadCollapsed(): boolean {
    try {
      return localStorage.getItem(COLLAPSED_KEY) === "collapsed";
    } catch {
      return false;
    }
  }

  export function saveCollapsed(collapsed: boolean): void {
    try {
      if (collapsed) localStorage.setItem(COLLAPSED_KEY, "collapsed");
      else localStorage.removeItem(COLLAPSED_KEY);
    } catch {
      // A browser that keeps nothing opens it again next time.
    }
  }
</script>

<script lang="ts">
  // The attributes of the selection, on the right edge of the window (inspector spec). For now
  // the source of a selected Mermaid diagram, and Tidy up for selected pen strokes
  // (shape-recognition spec).
  import type { Engine, EngineState } from "../engine";
  import { editSource, type SourceEditing } from "./sourceEditing";

  let {
    engine,
    diagram,
    collapsed = $bindable(),
    oneditor,
    strokes = false,
  }: { engine: Engine; diagram: EngineState["diagram"]; collapsed: boolean; oneditor: (id: string) => void; strokes?: boolean } = $props();

  /** How long "No shape found" stays after a Tidy up that changed nothing, in milliseconds. */
  const NOTHING_FOUND_TIME = 3000;
  let nothingFound = $state(false);
  let nothingTimer: ReturnType<typeof setTimeout> | undefined;

  function tidyUp(): void {
    clearTimeout(nothingTimer);
    nothingFound = engine.tidyUp() === 0;
    if (nothingFound) nothingTimer = setTimeout(() => (nothingFound = false), NOTHING_FOUND_TIME);
  }

  // A new selection does not keep the last message.
  $effect(() => {
    if (!strokes) nothingFound = false;
  });

  let text = $state("");
  let editing: SourceEditing | null = null;
  let shownId: string | null = null;

  // The text follows the diagram, except while the user types in it: the board gets the text
  // only after a pause, and its echo must not undo the keys typed meanwhile.
  $effect(() => {
    if (!diagram) {
      shownId = null;
      return;
    }
    if (editing && diagram.id === shownId) return;
    shownId = diagram.id;
    text = diagram.source;
  });

  function focus(): void {
    if (diagram) editing = editSource(engine, diagram.id);
  }

  function blur(): void {
    editing?.end(text);
    editing = null;
  }

  function toggle(): void {
    collapsed = !collapsed;
  }
</script>

<aside class="inspector" class:collapsed aria-label="Inspector" style:width="{collapsed ? INSPECTOR_STRIP : INSPECTOR_WIDTH}px">
  {#if collapsed}
    <button type="button" class="toggle" title="Show the inspector" aria-label="Expand inspector" onclick={toggle}>‹</button>
  {:else}
    <header>
      <h2>Inspector</h2>
      <button type="button" class="toggle" title="Hide the inspector" aria-label="Collapse inspector" onclick={toggle}>›</button>
    </header>
    {#if diagram}
      <label for="inspector-source">Mermaid source</label>
      <textarea
        id="inspector-source"
        spellcheck="false"
        bind:value={text}
        onfocus={focus}
        onblur={blur}
        oninput={() => editing?.input(text)}
      ></textarea>
      {#if diagram.error}
        <pre class="error" role="status">{diagram.error}</pre>
      {/if}
      <button type="button" class="open" onclick={() => diagram && oneditor(diagram.id)}>Open editor</button>
    {:else if strokes}
      <button type="button" class="open" onclick={tidyUp}>Tidy up</button>
      {#if nothingFound}
        <p class="hint" role="status">No shape found.</p>
      {/if}
    {:else}
      <p class="hint">Select a Mermaid diagram to see and edit its source here, or pen strokes to tidy them up into shapes.</p>
    {/if}
  {/if}
</aside>

<style>
  .inspector {
    position: absolute;
    top: 0;
    right: 0;
    bottom: 0;
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 12px;
    border-left: 1px solid #ddd;
    background: #fff;
    font-size: 14px;
  }

  .inspector.collapsed {
    padding: 12px 0;
    align-items: center;
  }

  header {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  h2 {
    margin: 0;
    font-size: 14px;
    font-weight: 600;
  }

  .toggle {
    width: 24px;
    height: 24px;
    padding: 0;
    border: 0;
    border-radius: 6px;
    background: transparent;
    color: #333;
    font-size: 18px;
    line-height: 1;
    cursor: pointer;
  }

  .toggle:hover {
    background: #f1f3f5;
  }

  label {
    color: #555;
  }

  textarea {
    flex: 0 1 240px;
    min-height: 120px;
    padding: 8px;
    border: 1px solid #ccc;
    border-radius: 6px;
    font: 13px/1.4 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    resize: vertical;
  }

  .error {
    margin: 0;
    max-height: 160px;
    overflow: auto;
    color: #c92a2a;
    font: 12px/1.4 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    white-space: pre-wrap;
  }

  .open {
    align-self: flex-start;
    padding: 6px 14px;
    border: 1px solid #ccc;
    border-radius: 6px;
    background: #fff;
    font: inherit;
    cursor: pointer;
  }

  .hint {
    margin: 0;
    color: #777;
  }
</style>
