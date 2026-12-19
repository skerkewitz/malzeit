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
  // The attributes of the selection, on the right edge of the window (inspector spec). For now
  // the source of a selected Mermaid diagram, the details, name and description of a selected
  // image (images spec), Tidy up for selected pen strokes (shape-recognition spec), and the
  // board itself when nothing is selected.
  import type { Engine, EngineState } from "../engine";
  import { formatBytes } from "./bytes";
  import { copyText } from "./copy";
  import { editSource, type SourceEditing } from "./sourceEditing";

  let {
    engine,
    diagram,
    image = null,
    collapsed = $bindable(),
    oneditor,
    strokes = false,
    board = null,
    onrename = () => {},
    onnew = () => {},
  }: {
    engine: Engine;
    diagram: EngineState["diagram"];
    image?: EngineState["image"];
    collapsed: boolean;
    oneditor: (id: string) => void;
    strokes?: boolean;
    board?: BoardInfo | null;
    onrename?: (name: string) => void;
    onnew?: () => void;
  } = $props();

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
    {:else if image}
      <dl class="details">
        <dt>ID</dt>
        <dd>{image.id}</dd>
        {#if image.picture}
          <dt>Size</dt>
          <dd>{image.picture.width} × {image.picture.height}</dd>
          <dt>Format</dt>
          <dd>{FORMATS[image.picture.type] ?? image.picture.type}</dd>
          <dt>File size</dt>
          <dd>{formatBytes(image.picture.bytes)}</dd>
        {/if}
      </dl>
      <label for="image-name">Name</label>
      <input
        id="image-name"
        maxlength="200"
        bind:value={imageName}
        onfocus={imageFocus}
        onblur={imageBlur}
        oninput={() => engine.setImageFields({ name: imageName })}
      />
      <label for="image-description">Description</label>
      <textarea
        id="image-description"
        class="description"
        maxlength="5000"
        bind:value={imageDescription}
        onfocus={imageFocus}
        onblur={imageBlur}
        oninput={() => engine.setImageFields({ description: imageDescription })}
      ></textarea>
    {:else if strokes}
      <button type="button" class="open" onclick={tidyUp}>Tidy up</button>
      {#if nothingFound}
        <p class="hint" role="status">No shape found.</p>
      {/if}
    {:else if board}
      <label for="board-name">Board name</label>
      <input
        id="board-name"
        maxlength="200"
        placeholder={board.placeholder}
        bind:value={boardName}
        onfocus={() => (naming = true)}
        onblur={nameBlur}
        oninput={() => onrename(boardName)}
      />
      {#if board.room}
        <span class="label">Link to send</span>
        {#each board.links as link, i (link)}
          <div class="link">
            <input id="room-link-{i}" readonly value={link} aria-label="Link to send" onfocus={(e) => e.currentTarget.select()} />
            <button type="button" onclick={() => copy(link, document.getElementById(`room-link-${i}`) as HTMLInputElement)}>{copied === link ? "Copied" : "Copy"}</button>
          </div>
        {/each}
      {/if}
      <button type="button" class="open" onclick={onnew}>{board.room ? "New room" : "New board"}</button>
    {:else}
      <p class="hint">
        Select a Mermaid diagram to see and edit its source here, an image to see its details and name it, or pen strokes to tidy them up
        into shapes.
      </p>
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

  label,
  .label {
    color: #555;
  }

  .link {
    display: flex;
    gap: 6px;
  }

  .link input {
    flex: 1;
    min-width: 0;
    font-size: 12px;
  }

  .link button {
    padding: 4px 10px;
    border: 1px solid #ccc;
    border-radius: 6px;
    background: #fff;
    font: inherit;
    cursor: pointer;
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

  .details {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 4px 12px;
    margin: 0 0 4px;
  }

  .details dt {
    color: #555;
  }

  .details dd {
    margin: 0;
    overflow-wrap: anywhere;
  }

  input {
    padding: 6px 8px;
    border: 1px solid #ccc;
    border-radius: 6px;
    font: inherit;
  }

  textarea.description {
    flex: 0 1 120px;
    min-height: 80px;
    font: inherit;
  }
</style>
