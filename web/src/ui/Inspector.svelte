<script lang="ts" module>
  /** The inspector's width open and collapsed, in pixels; the board takes the rest. Collapsed,
   * it floats over the board as a small bar at the top right. */
  export const INSPECTOR_WIDTH = 240;
  export const INSPECTOR_STRIP = 0;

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
  // The properties panel on the right edge of the window (inspector spec). Its header holds the
  // people in the room, Share and the collapse button. Below come sections that depend on what
  // is going on: the style of the selection and what the selected object has (a diagram's
  // source, an image's name and description, Tidy up for pen strokes); the style of new
  // objects while a drawing tool is active; and the room when nothing is selected. The board's
  // name is at the top left of the board, beside the menu (page-layout spec).
  import { isMindmap, MIN_TO_ALIGN, type Engine, type EngineState, type ToolName } from "../engine";
  import type { Person } from "../room/session";
  import { ALIGN_ITEMS, KEEP_FIRST } from "./align";
  import { copyText } from "./copy";
  import Icon from "./Icon.svelte";
  import { KEYS } from "./keys";
  import { tooltip } from "./tooltip";
  import FrameFields from "./FrameFields.svelte";
  import ImageFields from "./ImageFields.svelte";
  import PeopleRow from "./PeopleRow.svelte";
  import { editSource, type SourceEditing } from "./sourceEditing";
  import StyleControls from "./StyleControls.svelte";
  import { objectsStyle, toolStyle, type StyleChoice } from "./styleChoice";

  let {
    engine,
    state: es,
    collapsed = $bindable(),
    oneditor,
    links = [],
    shortLink,
    onnew = () => {},
    inRoom,
    people,
    you,
    following,
    onfollow,
    onshare,
    onlink,
    onleave,
  }: {
    engine: Engine;
    state: EngineState;
    collapsed: boolean;
    oneditor: (id: string) => void;
    /** The room's links to send, as the link dialog shows them. */
    links?: string[];
    /** The room's short link, or null when there is none. */
    shortLink: string | null;
    onnew?: () => void;
    inRoom: boolean;
    people: Person[];
    you: Person | null;
    following: string | null;
    onfollow: (client: string | null) => void;
    onshare: () => void;
    onlink: () => void;
    onleave: () => void;
  } = $props();

  let diagram = $derived(es.diagram);
  let mindmap = $derived(diagram !== null && isMindmap(diagram.source));
  /** Loaded for the first mind map, as it brings Mermaid's parser along. */
  const loadMindmapFields = () => import("./MindmapFields.svelte");
  let image = $derived(es.image);
  let frame = $derived(es.frame);
  let strokes = $derived(es.selection.strokes);
  let count = $derived(es.selection.count);

  const TOOL_LABELS: Record<ToolName, string> = {
    select: "Select",
    lasso: "Lasso",
    pen: "Pen",
    line: "Connector",
    shape: "Shape",
    arrow: "Connector",
    text: "Text",
    note: "Note",
    frame: "Frame",
    eraser: "Eraser",
  };

  // The selection's colours and widths come from the selected objects; with nothing selected,
  // the active tool's style for new objects (inspector spec, "Style in the inspector"). The
  // engine sends a new state after every change to the board, so `es` stands for the objects.
  let selectionStyle = $derived.by(() => {
    void es;
    const selected = new Set(engine.getSelection());
    return objectsStyle(engine.getObjects().filter((o) => selected.has(o.id)));
  });
  let newStyle = $derived(toolStyle(es));

  /** Markdown on or off for what `choice` is for: notes, or shapes and texts. */
  function setMarkdown(choice: StyleChoice, on: boolean): void {
    if (choice.kind === "note") engine.setNoteMarkdown(on);
    else engine.setTextMarkdown(on);
  }

  // Keep proportions of the selected shapes, images and notes: null when there are none
  // (inspector spec, "Keep proportions in the inspector").
  let kept = $derived.by(() => {
    void es;
    const selected = new Set(engine.getSelection());
    const takers = engine.getObjects().filter((o) => selected.has(o.id) && (o.type === "shape" || o.type === "image" || o.type === "note"));
    if (takers.length === 0) return null;
    const on = takers.filter((o) => "keepRatio" in o && o.keepRatio === true).length;
    return { all: on === takers.length, mixed: on > 0 && on < takers.length };
  });

  let copied: string | null = $state(null);

  async function copy(link: string, field: HTMLInputElement): Promise<void> {
    await copyText(link, field);
    copied = link;
  }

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

{#snippet share()}
  {#if inRoom}
    <button type="button" class="share" use:tooltip={{ label: "Share", detail: "Shows the room's link to send" }} onclick={onlink}><Icon name="link" size={14} />Share</button>
  {:else}
    <button type="button" class="share" use:tooltip={{ label: "Share", detail: "Turns the board into a room" }} onclick={onshare}><Icon name="link" size={14} />Share</button>
  {/if}
{/snippet}

{#snippet linkRow(id: string, link: string, label: string, tip: string)}
  <div class="link">
    <input {id} class="ui-field" readonly value={link} aria-label={label} onfocus={(e) => e.currentTarget.select()} />
    <button type="button" class="ui-button" use:tooltip={{ label: tip }} onclick={() => copy(link, document.getElementById(id) as HTMLInputElement)}
      >{copied === link ? "Copied" : "Copy"}</button
    >
  </div>
{/snippet}

<aside class="inspector" class:collapsed aria-label="Inspector" style:width={collapsed ? null : `${INSPECTOR_WIDTH}px`}>
  {#if collapsed}
    {#if inRoom}<PeopleRow {people} {you} {following} {onfollow} />{/if}
    {@render share()}
    <button type="button" class="ui-icon-btn quiet" use:tooltip={{ label: "Show the inspector" }} aria-label="Expand inspector" onclick={toggle}><Icon name="panel" /></button>
  {:else}
    <header>
      {#if inRoom}
        <PeopleRow {people} {you} {following} {onfollow} />
      {:else}
        <span class="muted">Only you</span>
      {/if}
      <span class="spacer"></span>
      {@render share()}
      <button type="button" class="ui-icon-btn quiet" use:tooltip={{ label: "Hide the inspector" }} aria-label="Collapse inspector" onclick={toggle}><Icon name="panel" /></button>
    </header>

    <div class="sections">
      {#if es.selection.locked}
        <section>
          <div class="heading">
            <h3 class="ui-title">Locked</h3>
            <span class="muted">{count === 1 ? "1 object" : `${count} objects`}</span>
          </div>
          <button type="button" class="ui-button" use:tooltip={{ label: "Unlock", key: KEYS.lock }} onclick={() => engine.arrange("unlock")}><Icon name="unlock" size={14} />Unlock</button>
          <p class="ui-hint">Locked objects stay as they are until you unlock them.</p>
        </section>
      {:else if count > 0}
        {#if selectionStyle.kind}
          <section>
            <div class="heading">
              <h3 class="ui-title">Selection</h3>
              <span class="muted">{count === 1 ? "1 object" : `${count} objects`}</span>
            </div>
            <StyleControls
              choice={selectionStyle}
              layout="panel"
              oncolor={(c) => engine.setColor(c)}
              onwidth={(w) => engine.setWidth(w)}
              onpreview={(w) => engine.previewWidth(w)}
              onkind={(k) => engine.setShapeKind(k)}
              onfill={(f) => engine.setFill(f)}
              onradius={(r) => engine.setRadius(r)}
              onoutline={(o) => engine.setOutline(o)}
              ontextsize={(s) => engine.setTextSize(s)}
              onfit={(f) => engine.setTextFit(f)}
              onconnector={(c) => engine.setConnector(c)}
              onalign={(a) => engine.setTextAlign(a)}
              onmarkdown={(on) => setMarkdown(selectionStyle, on)}
            />
          </section>
        {/if}
        {#if kept}
          <section>
            <h3 class="ui-title">Size</h3>
            <label class="check-row" use:tooltip={{ label: "Keep proportions", detail: "Width and height keep their ratio when resized" }}>
              <input type="checkbox" checked={kept.all} indeterminate={kept.mixed} onchange={(e) => engine.setKeepRatio(e.currentTarget.checked)} />
              Keep proportions
            </label>
          </section>
        {/if}
        {#if frame}
          <section>
            <h3 class="ui-title">Frame</h3>
            <FrameFields {engine} {frame} />
          </section>
        {/if}
        {#if es.selection.alignable >= MIN_TO_ALIGN}
          <section>
            <h3 class="ui-title">Align</h3>
            <div class="align" role="group" aria-label="Align">
              {#each ALIGN_ITEMS as item (item.command)}
                <button
                  type="button"
                  class="ui-icon-btn"
                  use:tooltip={{ label: item.label, key: item.keys }}
                  aria-label={item.label}
                  disabled={es.selection.alignable < item.needs}
                  onclick={() => engine.align(item.command)}
                >
                  <Icon name={item.icon} />
                </button>
              {/each}
            </div>
            <label class="check-row" use:tooltip={{ label: KEEP_FIRST.label, detail: KEEP_FIRST.detail }}>
              <input type="checkbox" checked={es.keepFirst} onchange={(e) => engine.setKeepFirst(e.currentTarget.checked)} />
              {KEEP_FIRST.label}
            </label>
          </section>
        {/if}
        {#if mindmap}
          {#await loadMindmapFields() then { default: MindmapFields }}
            {#if diagram}
              <section>
                <h3 class="ui-title">Colours</h3>
                {#key diagram.id}<MindmapFields {engine} {diagram} />{/key}
              </section>
            {/if}
          {/await}
        {/if}
        {#if diagram}
          <section>
            <h3 class="ui-title">Diagram</h3>
            <textarea
              class="code"
              aria-label="Mermaid source"
              spellcheck="false"
              bind:value={text}
              onfocus={focus}
              onblur={blur}
              oninput={() => editing?.input(text)}
            ></textarea>
            {#if diagram.error}
              <pre class="error" role="status">{diagram.error}</pre>
            {/if}
            <button type="button" class="ui-button" use:tooltip={{ label: "Open editor", detail: "Edits the source in a larger window" }} onclick={() => diagram && oneditor(diagram.id)}>
              <Icon name="edit" size={14} />Open editor
            </button>
          </section>
        {:else if image}
          <section>
            <h3 class="ui-title">Image</h3>
            <ImageFields {engine} {image} />
          </section>
        {:else if strokes}
          <section>
            <h3 class="ui-title">Shapes</h3>
            <button type="button" class="ui-button" use:tooltip={{ label: "Tidy up", detail: "Turns strokes that look like shapes into shapes" }} onclick={tidyUp}>Tidy up</button>
            {#if nothingFound}
              <p class="ui-hint" role="status">No shape found.</p>
            {/if}
          </section>
        {:else if !frame && !selectionStyle.kind && es.selection.alignable < MIN_TO_ALIGN}
          <p class="ui-hint footnote">
            Select a Mermaid diagram to see and edit its source here, an image to see its details and name it, or pen strokes to tidy them up
            into shapes.
          </p>
        {/if}
      {:else}
        {#if newStyle.kind}
          <section>
            <div class="heading">
              <h3 class="ui-title">{TOOL_LABELS[es.tool]}</h3>
              <span class="muted">New objects</span>
            </div>
            <StyleControls
              choice={newStyle}
              layout="panel"
              oncolor={(c) => engine.setColor(c)}
              onwidth={(w) => engine.setWidth(w)}
              ontextsize={(s) => engine.setTextSize(s)}
              onkind={(k) => engine.setShapeKind(k)}
              onfill={(f) => engine.setFill(f)}
              onradius={(r) => engine.setRadius(r)}
              onoutline={(o) => engine.setOutline(o)}
              onconnector={(c) => engine.setConnector(c)}
              onmarkdown={(on) => setMarkdown(newStyle, on)}
            />
          </section>
        {/if}
        {#if inRoom}
          <section>
            <h3 class="ui-title">Room</h3>
            <span class="ui-key">Link to send</span>
            {#each links as link, i (link)}
              {@render linkRow(`room-link-${i}`, link, "Link to send", "Copy the link")}
            {/each}
            {#if shortLink}
              <span class="ui-key">Short link</span>
              {@render linkRow("room-short-link", shortLink, "Short link", "Copy the short link")}
            {/if}
            <div class="pair">
              <button type="button" class="ui-button" use:tooltip={{ label: "New room", detail: "Leaves this one and starts an empty one" }} onclick={onnew}><Icon name="newBoard" size={14} />New room</button>
              <button type="button" class="ui-button" aria-label="Leave" use:tooltip={{ label: "Leave the room", detail: "Goes back to your own board" }} onclick={onleave}><Icon name="leave" size={14} />Leave</button>
            </div>
          </section>
        {/if}
        {#if !newStyle.kind && !inRoom}
          <p class="ui-hint footnote">Select something to see its properties here, or pick a drawing tool to set the style of what you draw.</p>
        {/if}
      {/if}
    </div>
  {/if}
</aside>

<style>
  .align {
    display: flex;
    justify-content: space-between;
  }

  .check-row {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-top: 8px;
    cursor: pointer;
  }

  .check-row input {
    margin: 0;
    accent-color: var(--ui-accent);
  }

  .align .ui-icon-btn {
    min-width: 0;
    padding: 0;
    width: 26px;
  }

  .inspector {
    position: absolute;
    top: 0;
    right: 0;
    bottom: 0;
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    border-left: 1px solid var(--ui-line);
    background: var(--ui-surface);
    color: var(--ui-text);
    font: var(--ui-font);
    user-select: none;
  }

  .inspector.collapsed {
    top: 12px;
    right: 12px;
    bottom: auto;
    flex-direction: row;
    align-items: center;
    gap: 6px;
    padding: 4px 4px 4px 8px;
    border: 0;
    border-radius: var(--ui-panel-radius);
    box-shadow: var(--ui-shadow);
  }

  header {
    display: flex;
    align-items: center;
    gap: 4px;
    min-height: var(--ui-control);
    padding: 6px 6px 6px 12px;
    border-bottom: 1px solid var(--ui-line);
  }

  .spacer {
    flex: 1;
  }

  .muted {
    color: var(--ui-text-3);
  }

  .quiet {
    color: var(--ui-text-2);
  }

  .sections {
    flex: 1;
    overflow-y: auto;
  }

  section {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 10px 12px 12px;
    border-bottom: 1px solid var(--ui-line);
  }

  .heading {
    display: flex;
    margin-bottom: 2px;
    align-items: baseline;
    justify-content: space-between;
  }

  .heading .muted {
    font-size: var(--ui-small);
  }

  /* Quiet: the accent only in the text, until the pointer is on it. */
  .share {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    height: 24px;
    padding: 0 8px;
    border: 0;
    border-radius: var(--ui-radius);
    background: transparent;
    color: var(--ui-accent);
    font: inherit;
    font-weight: 500;
    cursor: pointer;
  }

  .share:hover {
    background: var(--ui-accent-soft);
  }

  .pair {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 6px;
    margin-top: 2px;
  }

  .code {
    box-sizing: border-box;
    width: 100%;
    height: 140px;
    padding: 6px 8px;
    border: 1px solid transparent;
    border-radius: var(--ui-radius);
    background: var(--ui-field);
    color: var(--ui-text);
    font: var(--ui-small) / 1.45 var(--ui-mono);
    resize: vertical;
    user-select: text;
  }

  .code:focus {
    outline: none;
    border-color: var(--ui-accent);
    background: var(--ui-surface);
  }

  .error {
    margin: 0;
    max-height: 120px;
    overflow: auto;
    color: var(--ui-error);
    font: var(--ui-small) / 1.4 var(--ui-mono);
    white-space: pre-wrap;
  }

  .link {
    display: flex;
    gap: 4px;
  }

  .link .ui-field {
    flex: 1;
    color: var(--ui-text-2);
    font-size: var(--ui-small);
    text-overflow: ellipsis;
  }

  .link .ui-button {
    min-width: 58px;
  }

  .footnote {
    padding: 10px 12px;
    color: var(--ui-text-3);
  }
</style>
