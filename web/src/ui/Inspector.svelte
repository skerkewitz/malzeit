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

  /** The board, shown when nothing is selected (inspector spec, "The board in the inspector"). */
  export interface BoardInfo {
    /** The board's name, or null before it is saved, opened or named. */
    name: string | null;
    /** The name the next save would use. */
    placeholder: string;
    /** Whether the page is in a room. */
    room: boolean;
    /** The room's links to send, as the link dialog shows them. */
    links: string[];
  }
</script>

<script lang="ts">
  // The properties panel on the right edge of the window (inspector spec). Its header holds the
  // people in the room, Share and the zoom. Below come sections that depend on what is going
  // on: the style of the selection and what the selected object has (a diagram's source, an
  // image's name and description, Tidy up for pen strokes); the style of new objects while a
  // drawing tool is active; and the board and the room when nothing is selected.
  import { COLORS, NOTE_COLORS, WIDTHS, type Engine, type EngineState, type ToolName } from "../engine";
  import type { Person } from "../room/session";
  import { formatBytes } from "./bytes";
  import { copyText } from "./copy";
  import Icon from "./Icon.svelte";
  import PeopleRow from "./PeopleRow.svelte";
  import { editSource, type SourceEditing } from "./sourceEditing";
  import ZoomDisplay from "./ZoomDisplay.svelte";

  let {
    engine,
    state: es,
    collapsed = $bindable(),
    oneditor,
    board = null,
    onrename = () => {},
    onnew = () => {},
    zoom,
    onzoomreset,
    onzoomstep,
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
    board?: BoardInfo | null;
    onrename?: (name: string) => void;
    onnew?: () => void;
    zoom: number;
    onzoomreset: () => void;
    onzoomstep: (direction: 1 | -1) => void;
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
  let image = $derived(es.image);
  let strokes = $derived(es.selection.strokes);
  let count = $derived(es.selection.count);

  const TOOL_LABELS: Record<ToolName, string> = {
    select: "Select",
    lasso: "Lasso",
    pen: "Pen",
    line: "Line",
    rect: "Rectangle",
    ellipse: "Ellipse",
    arrow: "Arrow",
    text: "Text",
    note: "Note",
    eraser: "Eraser",
  };
  /** A drawing tool whose new objects have a style. */
  let styledTool = $derived(es.tool !== "select" && es.tool !== "lasso" && es.tool !== "eraser");
  // The note tool has colours of its own and no widths (sticky-notes spec), and so has a
  // selection of only notes (drawing-style spec).
  let notes = $derived(count > 0 ? es.selection.onlyNotes : es.tool === "note");

  // Keeps the focus where it is, so a click on a swatch does not end the text being written
  // through a lost focus.
  const keepFocus = (e: MouseEvent) => e.preventDefault();

  let boardName = $state("");
  /** Whether the name field has the focus: the trimmed name must not undo spaces typed. */
  let naming = false;
  let copied: string | null = $state(null);

  $effect(() => {
    const name = board?.name ?? "";
    if (!naming) boardName = name;
  });

  function nameBlur(): void {
    naming = false;
    boardName = board?.name ?? "";
  }

  async function copy(link: string, field: HTMLInputElement): Promise<void> {
    await copyText(link, field);
    copied = link;
  }

  const FORMATS: Record<string, string> = { "image/png": "PNG", "image/jpeg": "JPEG" };

  let imageName = $state("");
  let imageDescription = $state("");
  /** Whether one of the image's fields has the focus: its echo must not undo keys typed. */
  let imageEditing = false;
  let imageShown: string | null = null;

  $effect(() => {
    if (!image) {
      imageShown = null;
      return;
    }
    if (imageEditing && image.id === imageShown) return;
    imageShown = image.id;
    imageName = image.name;
    imageDescription = image.description;
  });

  // Each field is one step in the history, from its first change until it is left (images
  // spec, "Image changes in the history").
  function imageFocus(): void {
    if (!image) return;
    engine.editImage(image.id);
    imageEditing = true;
  }

  function imageBlur(): void {
    engine.endEdit();
    imageEditing = false;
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
    <button type="button" class="primary" title="Invite colleagues" aria-label="Room link" onclick={onlink}>Share</button>
  {:else}
    <button type="button" class="primary" title="Share the board" aria-label="Share" onclick={onshare}>Share</button>
  {/if}
{/snippet}

{#snippet colours()}
  <div class="row">
    <span class="key">{notes ? "Fill" : "Colour"}</span>
    <div class="swatches">
      {#each notes ? NOTE_COLORS : COLORS as color (color.value)}
        <button
          type="button"
          class="swatch"
          title={color.name}
          aria-label={color.name}
          aria-pressed={(notes ? es.noteColor : es.color) === color.value}
          onmousedown={keepFocus}
          onclick={() => engine.setColor(color.value)}
        >
          <span style:background={color.value}></span>
        </button>
      {/each}
    </div>
  </div>
  {#if !notes}
    <div class="row">
      <span class="key">{es.tool === "text" && count === 0 ? "Size" : "Width"}</span>
      <div class="segments" role="group" aria-label="Width">
        {#each WIDTHS as width (width.value)}
          <button
            type="button"
            title={width.name}
            aria-label={width.name}
            aria-pressed={es.width === width.value}
            onmousedown={keepFocus}
            onclick={() => engine.setWidth(width.value)}
          >
            <span class="stroke" style:height="{Math.max(1, width.value * 0.75)}px"></span>
          </button>
        {/each}
      </div>
    </div>
  {/if}
{/snippet}

<aside class="inspector" class:collapsed aria-label="Inspector" style:width={collapsed ? null : `${INSPECTOR_WIDTH}px`}>
  {#if collapsed}
    {#if inRoom}<PeopleRow {people} {you} {following} {onfollow} />{/if}
    <ZoomDisplay {zoom} onreset={onzoomreset} onstep={onzoomstep} />
    {@render share()}
    <button type="button" class="icon" title="Show the inspector" aria-label="Expand inspector" onclick={toggle}><Icon name="panel" /></button>
  {:else}
    <header>
      <div class="bar">
        {#if inRoom}
          <PeopleRow {people} {you} {following} {onfollow} />
        {:else}
          <span class="muted">Only you</span>
        {/if}
        <span class="spacer"></span>
        {@render share()}
      </div>
      <div class="bar">
        <ZoomDisplay {zoom} onreset={onzoomreset} onstep={onzoomstep} />
        <span class="spacer"></span>
        <button type="button" class="icon" title="Hide the inspector" aria-label="Collapse inspector" onclick={toggle}><Icon name="panel" /></button>
      </div>
    </header>

    <div class="sections">
      {#if count > 0}
        {#if !diagram && !image}
          <section>
            <div class="heading">
              <h3>Selection</h3>
              <span class="muted">{count === 1 ? "1 object" : `${count} objects`}</span>
            </div>
            {@render colours()}
          </section>
        {/if}
        {#if diagram}
          <section>
            <h3>Diagram</h3>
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
            <button type="button" class="secondary wide" onclick={() => diagram && oneditor(diagram.id)}>
              <Icon name="edit" size={14} />Open editor
            </button>
          </section>
        {:else if image}
          <section>
            <h3>Image</h3>
            <div class="row">
              <label class="key" for="image-name">Name</label>
              <input
                id="image-name"
                class="field"
                maxlength="200"
                bind:value={imageName}
                onfocus={imageFocus}
                onblur={imageBlur}
                oninput={() => engine.setImageFields({ name: imageName })}
              />
            </div>
            <div class="row top">
              <label class="key" for="image-description">Description</label>
              <textarea
                id="image-description"
                class="field"
                maxlength="5000"
                bind:value={imageDescription}
                onfocus={imageFocus}
                onblur={imageBlur}
                oninput={() => engine.setImageFields({ description: imageDescription })}
              ></textarea>
            </div>
          </section>
          <section>
            <h3>Details</h3>
            <dl class="details">
              {#if image.picture}
                <dt>Size</dt>
                <dd>{image.picture.width} × {image.picture.height}</dd>
                <dt>Format</dt>
                <dd>{FORMATS[image.picture.type] ?? image.picture.type}</dd>
                <dt>File size</dt>
                <dd>{formatBytes(image.picture.bytes)}</dd>
              {/if}
              <dt>ID</dt>
              <dd class="id">{image.id}</dd>
            </dl>
          </section>
        {:else if strokes}
          <section>
            <h3>Shapes</h3>
            <button type="button" class="secondary wide" onclick={tidyUp}>Tidy up</button>
            {#if nothingFound}
              <p class="hint" role="status">No shape found.</p>
            {/if}
          </section>
        {:else}
          <p class="hint footnote">
            Select a Mermaid diagram to see and edit its source here, an image to see its details and name it, or pen strokes to tidy them up
            into shapes.
          </p>
        {/if}
      {:else}
        {#if styledTool}
          <section>
            <div class="heading">
              <h3>{TOOL_LABELS[es.tool]}</h3>
              <span class="muted">New objects</span>
            </div>
            {@render colours()}
          </section>
        {/if}
        {#if board}
          <section>
            <h3>Board</h3>
            <div class="row">
              <span class="key" aria-hidden="true">Name</span>
              <input
                class="field"
                aria-label="Board name"
                maxlength="200"
                placeholder={board.placeholder}
                bind:value={boardName}
                onfocus={() => (naming = true)}
                onblur={nameBlur}
                oninput={() => onrename(boardName)}
              />
            </div>
            {#if !board.room}
              <button type="button" class="secondary wide" onclick={onnew}><Icon name="newBoard" size={14} />New board</button>
            {/if}
          </section>
          {#if board.room}
            <section>
              <h3>Room</h3>
              <span class="caption">Link to send</span>
              {#each board.links as link, i (link)}
                <div class="link">
                  <input id="room-link-{i}" class="field" readonly value={link} aria-label="Link to send" onfocus={(e) => e.currentTarget.select()} />
                  <button
                    type="button"
                    class="secondary"
                    onclick={() => copy(link, document.getElementById(`room-link-${i}`) as HTMLInputElement)}>{copied === link ? "Copied" : "Copy"}</button
                  >
                </div>
              {/each}
              <div class="pair">
                <button type="button" class="secondary" onclick={onnew}><Icon name="newBoard" size={14} />New room</button>
                <button type="button" class="secondary" aria-label="Leave" title="Leave the room" onclick={onleave}><Icon name="leave" size={14} />Leave</button>
              </div>
            </section>
          {/if}
        {/if}
      {/if}
    </div>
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
    border-left: 1px solid var(--ui-line);
    background: #fff;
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
    border-radius: 10px;
    box-shadow: var(--ui-shadow);
  }

  header {
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: 6px 8px 4px 12px;
    border-bottom: 1px solid var(--ui-line);
  }

  .bar {
    display: flex;
    align-items: center;
    gap: 6px;
    min-height: var(--ui-control);
  }

  .bar :global(.zoom) {
    margin-left: -6px;
  }

  .spacer {
    flex: 1;
  }

  .muted {
    color: var(--ui-text-3);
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

  h3 {
    margin: 0 0 2px;
    font-size: 11px;
    font-weight: 600;
  }

  .heading h3 {
    margin: 0;
  }

  .heading .muted {
    font-size: 11px;
  }

  .row {
    display: grid;
    grid-template-columns: 52px 1fr;
    align-items: center;
    min-height: var(--ui-control);
  }

  .row.top {
    align-items: start;
  }

  .row.top .key {
    padding-top: 6px;
  }

  .key,
  .caption {
    color: var(--ui-text-2);
    font-size: 11px;
  }

  button {
    font: inherit;
    color: inherit;
    cursor: pointer;
  }

  .icon {
    display: grid;
    place-items: center;
    width: var(--ui-control);
    height: var(--ui-control);
    padding: 0;
    border: 0;
    border-radius: var(--ui-radius);
    background: transparent;
    color: var(--ui-text-2);
  }

  .icon:hover {
    background: var(--ui-hover);
    color: var(--ui-text);
  }

  .primary {
    height: 24px;
    padding: 0 12px;
    border: 0;
    border-radius: var(--ui-radius);
    background: var(--ui-accent);
    color: #fff;
    font-weight: 500;
  }

  .primary:hover {
    filter: brightness(0.94);
  }

  .secondary {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    height: var(--ui-control);
    padding: 0 10px;
    border: 1px solid var(--ui-line);
    border-radius: var(--ui-radius);
    background: #fff;
    white-space: nowrap;
  }

  .secondary:hover {
    background: var(--ui-hover);
  }

  .wide {
    width: 100%;
  }

  .pair {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 6px;
    margin-top: 2px;
  }

  .swatches {
    display: flex;
    justify-content: space-between;
    gap: 2px;
  }

  .swatch {
    display: grid;
    place-items: center;
    width: 24px;
    height: 24px;
    padding: 0;
    border: 0;
    border-radius: 5px;
    background: transparent;
  }

  .swatch:hover {
    background: var(--ui-hover);
  }

  .swatch span {
    width: 16px;
    height: 16px;
    border-radius: 4px;
    /* The light note colours need an edge on the white panel. */
    box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.12);
  }

  .swatch[aria-pressed="true"] {
    box-shadow: inset 0 0 0 1.5px var(--ui-accent);
  }

  .segments {
    display: flex;
    padding: 2px;
    border-radius: var(--ui-radius);
    background: var(--ui-field);
  }

  .segments button {
    flex: 1;
    display: grid;
    place-items: center;
    height: 22px;
    padding: 0 6px;
    border: 0;
    border-radius: 4px;
    background: transparent;
  }

  .segments button[aria-pressed="true"] {
    background: #fff;
    box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.06), 0 1px 2px rgba(0, 0, 0, 0.08);
  }

  .stroke {
    width: 100%;
    max-width: 28px;
    border-radius: 3px;
    background: var(--ui-text-2);
  }

  .segments button[aria-pressed="true"] .stroke {
    background: var(--ui-text);
  }

  .field {
    box-sizing: border-box;
    width: 100%;
    min-width: 0;
    height: var(--ui-control);
    padding: 0 7px;
    border: 1px solid transparent;
    border-radius: var(--ui-radius);
    background: var(--ui-field);
    color: var(--ui-text);
    font: inherit;
    user-select: text;
  }

  .field:hover {
    border-color: var(--ui-line);
  }

  .field:focus {
    outline: none;
    border-color: var(--ui-accent);
    background: #fff;
  }

  .field::placeholder {
    color: var(--ui-text-3);
  }

  textarea.field {
    height: 64px;
    padding: 5px 7px;
    resize: vertical;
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
    font: 11px/1.45 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    resize: vertical;
    user-select: text;
  }

  .code:focus {
    outline: none;
    border-color: var(--ui-accent);
    background: #fff;
  }

  .error {
    margin: 0;
    max-height: 120px;
    overflow: auto;
    color: #c92a2a;
    font: 11px/1.4 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    white-space: pre-wrap;
  }

  .link {
    display: flex;
    gap: 4px;
  }

  .link .field {
    flex: 1;
    color: var(--ui-text-2);
    font-size: 11px;
    text-overflow: ellipsis;
  }

  .link .secondary {
    min-width: 58px;
  }

  .hint {
    margin: 0;
    color: var(--ui-text-2);
    font-size: 11px;
  }

  .footnote {
    padding: 10px 12px;
    color: var(--ui-text-3);
  }

  .details {
    display: grid;
    grid-template-columns: 52px 1fr;
    gap: 4px 0;
    margin: 0;
    font-size: 11px;
  }

  .details dt {
    color: var(--ui-text-2);
  }

  .details dd {
    margin: 0;
    overflow-wrap: anywhere;
    font-variant-numeric: tabular-nums;
  }

  .details .id {
    color: var(--ui-text-3);
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  }
</style>
