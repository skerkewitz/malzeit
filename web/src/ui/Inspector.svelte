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
  // people in the room, Share and the collapse button. Below comes what depends on what
  // is going on: a row for each property of the selection, whose choices open in a popup beside the panel, and
  // what the selected object has besides (a diagram's
  // look and source, an image's name and description, Tidy up for pen strokes); the style of new
  // objects while a drawing tool is active; and the room when nothing is selected. The board's
  // name is at the top left of the board, beside the menu (page-layout spec).
  import { untrack } from "svelte";
  import { canSwapHeads, isFlowchart, isMindmap, LOOKS, MIN_TO_ALIGN, type BoardObject, type Engine, type EngineState, type ToolName } from "../engine";
  import type { Person } from "../room/session";
  import { ALIGN_ITEMS, KEEP_FIRST } from "./align";
  import ChoiceRow from "./ChoiceRow.svelte";
  import { copyText } from "./copy";
  import Button from "./Button.svelte";
  import { KEYS } from "./keys";
  import { tooltip } from "./tooltip.svelte";
  import { enqueue, sourceOf } from "./diagramEdit";
  import FrameFields from "./FrameFields.svelte";
  import ImageFields from "./ImageFields.svelte";
  import OpacityControl from "./OpacityControl.svelte";
  import PeopleRow from "./PeopleRow.svelte";
  import PlaceFields from "./PlaceFields.svelte";
  import PlaceRow from "./PlaceRow.svelte";
  import { followDrawn } from "./placement";
  import { DRAFT_KEPT, drafts, tooLong } from "./sourceDrafts";
  import { editSource, type SourceEditing } from "./sourceEditing";
  import TooLong from "./TooLong.svelte";
  import SelectionHeading from "./SelectionHeading.svelte";
  import StyleRows from "./StyleRows.svelte";
  import { objectsStyle, toolStyle, type StyleChoice } from "./styleChoice";
  import { textField } from "./typedField";

  let {
    engine,
    state: es,
    collapsed = $bindable(),
    width = $bindable(0),
    oneditor,
    onconvert,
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
    onsay,
  }: {
    engine: Engine;
    state: EngineState;
    collapsed: boolean;
    /** Its width on the page now, open or collapsed. */
    width?: number;
    oneditor: (id: string) => void;
    /** Adds the flowchart of the diagram `id` as shapes beside it. */
    onconvert: (id: string) => void;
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
    /** Tells the user something. */
    onsay: (message: string) => void;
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
    highlighter: "Highlighter",
    line: "Connector",
    shape: "Shape",
    arrow: "Connector",
    text: "Text",
    note: "Note",
    frame: "Frame",
    eraser: "Eraser",
    laser: "Laser pointer",
  };

  // The selection's colours and widths come from the selected objects; with nothing selected,
  // the active tool's style for new objects (inspector spec, "Style in the inspector"). The
  // engine sends a new state after every change to the board, so `es` stands for the objects.
  let selected = $derived.by(() => {
    void es;
    return engine.objectsOf(engine.getSelection());
  });
  /** Goes up when a drag, also somebody else's, changed the style of the selection, of which `es` says nothing. */
  let dragged = $state(0);
  let drawn = $derived.by(() => {
    void es;
    void dragged;
    const objects = engine.drawnObjects(engine.getSelection());
    return { objects, style: styleOf(objects) };
  });
  let selectionStyle = $derived(drawn.style);

  function styleOf(objects: BoardObject[]): StyleChoice {
    const ends = objects.flatMap((o) => (o.type === "connector" ? [o.start, o.end].flatMap((end) => end?.id ?? []) : []));
    const stuckTo = new Map(ends.length ? engine.drawnObjects(ends).map((o) => [o.id, o] as const) : []);
    return objectsStyle(objects, (id) => stuckTo.get(id));
  }

  // Most frames change none of the selected objects, and most drags none of their style: then nothing is made again.
  $effect(() => {
    if (collapsed || count === 0) return;
    return untrack(() =>
      followDrawn(engine, () => {
        const objects = engine.drawnObjects(engine.getSelection());
        if (objects.length === drawn.objects.length && objects.every((o, i) => o === drawn.objects[i])) return;
        if (JSON.stringify(styleOf(objects)) !== JSON.stringify(drawn.style)) dragged++;
      }),
    );
  });
  /** Of each group and single object that is selected; none for frames alone. */
  let opacities = $derived.by(() => {
    void es;
    return engine.opacitiesOf(engine.getSelection());
  });
  let newStyle = $derived(toolStyle(es));

  /** What the rows are for: other objects or another tool close the popup. Line and Arrow are one tool with another head. */
  let context = $derived([es.tool === "line" ? "arrow" : es.tool, es.selection.locked, ...selected.map((o) => o.id)].join());
  /** The row whose popup is open, and what it was opened for. */
  let opened = $state.raw<{ row: string; of: string } | null>(null);
  let openRow = $derived(opened?.of === context ? opened.row : null);
  const openPopup = (row: string | null) => (opened = row === null ? null : { row, of: context });
  // Also when the same objects are selected again later.
  $effect(() => {
    void context;
    void collapsed;
    return () => (opened = null);
  });

  let hasConnected = $derived.by(() => {
    void es;
    return engine.hasConnected(engine.getSelection());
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
  const long = $derived(tooLong(text));
  /** The diagram for which a source that is too long was typed here. */
  let typedLong: string | null = null;

  // The text follows the diagram, except while the user types in it: the board gets the text
  // only after a pause, and its echo must not undo the keys typed meanwhile.
  $effect(() => {
    if (typedLong && typedLong !== diagram?.id) {
      if (drafts.has(typedLong) && engine.objectsOf([typedLong]).length) onsay(DRAFT_KEPT);
      typedLong = null;
    }
    if (!diagram) {
      shownId = null;
      return;
    }
    if (editing?.open && diagram.id === shownId) return;
    shownId = diagram.id;
    text = drafts.get(diagram.id) ?? diagram.source;
  });

  function focus(): void {
    if (!diagram) return;
    editing = editSource(engine, diagram.id);
    // What the source editor had not sent yet is on the board now.
    text = drafts.get(diagram.id) ?? sourceOf(engine, diagram.id);
  }

  function input(): void {
    // Undo and others end the edit while the box keeps the focus.
    if (diagram && !editing?.open) editing = editSource(engine, diagram.id);
    editing?.input(text);
    typedLong = diagram && drafts.has(diagram.id) ? diagram.id : null;
  }

  function discard(): void {
    if (!diagram) return;
    drafts.delete(diagram.id);
    text = sourceOf(engine, diagram.id);
  }

  function blur(): void {
    editing?.end();
    editing = null;
  }

  function toggle(): void {
    collapsed = !collapsed;
  }
</script>

{#snippet share()}
  {#if inRoom}
    <Button class="share" tip={{ label: "Share", detail: "Shows the room's link to send" }} icon="link" iconSize={14} text="Share" onclick={onlink} takesFocus />
  {:else}
    <Button class="share" tip={{ label: "Share", detail: "Turns the board into a room" }} icon="link" iconSize={14} text="Share" onclick={onshare} takesFocus />
  {/if}
{/snippet}

{#snippet place()}
  {const ids = $derived(selected.map((o) => o.id))}
  {const ratio = $derived(es.selection.locked ? null : selectionStyle.keepRatio)}
  <PlaceRow {engine} {ids} {opacities} open={openRow === "place"} onopen={(on) => openPopup(on ? "place" : null)}>
    <PlaceFields {engine} {ids} {ratio} onratio={(keepRatio) => engine.applyStyle({ keepRatio })} />
    {#if opacities.length && !es.selection.locked}
      <OpacityControl
        {ids}
        value={opacities.every((v) => v === opacities[0]) ? opacities[0] : null}
        onopacity={(opacity, ids) => engine.applyStyle({ opacity }, ids)}
        onpreview={(opacity, ids) => engine.previewStyle(opacity === null ? null : { opacity }, ids)}
      />
    {/if}
  </PlaceRow>
{/snippet}

{#snippet linkRow(id: string, link: string, label: string, tip: string)}
  <div class="link">
    <input {id} class="ui-field" readonly value={link} aria-label={label} onfocus={(e) => e.currentTarget.select()} {@attach textField()} />
    <Button class="ui-button" tip={{ label: tip }} text={copied === link ? "Copied" : "Copy"} onclick={() => copy(link, document.getElementById(id) as HTMLInputElement)} takesFocus />
  </div>
{/snippet}

<aside class={["inspector", { collapsed }]} aria-label="Inspector" style:width={collapsed ? null : `${INSPECTOR_WIDTH}px`} bind:offsetWidth={width}>
  {#if collapsed}
    {#if inRoom}<PeopleRow {people} {you} {following} {onfollow} />{/if}
    {@render share()}
    <Button class="ui-icon-btn quiet" tip={{ label: "Show the inspector" }} name="Expand inspector" icon="panel" onclick={toggle} takesFocus />
  {:else}
    <header>
      {#if inRoom}
        <PeopleRow {people} {you} {following} {onfollow} />
      {:else}
        <span class="muted">Only you</span>
      {/if}
      <span class="spacer"></span>
      {@render share()}
      <Button class="ui-icon-btn quiet" tip={{ label: "Hide the inspector" }} name="Collapse inspector" icon="panel" onclick={toggle} takesFocus />
    </header>

    <div class="sections">
      {#if count > 0}
        {#key context}
          <div class="rows">
            <div class="heading"><SelectionHeading objects={selected} locked={es.selection.locked} /></div>
            {@render place()}
            {#if !es.selection.locked}
              <StyleRows
                choice={selectionStyle}
                drawn={drawn.objects}
                {selected}
                open={openRow}
                onopen={openPopup}
                onswapheads={canSwapHeads(drawn.objects) ? () => engine.swapHeads(engine.getSelection()) : undefined}
                onchange={(changes, ids) => engine.applyStyle(changes, ids)}
                onpreview={(changes, ids) => engine.previewStyle(changes, ids)}
              />
            {/if}
          </div>
        {/key}
      {/if}
      {#if es.selection.locked}
        <section>
          <Button class="ui-button" tip={{ label: "Unlock", key: KEYS.lock }} icon="unlock" iconSize={14} text="Unlock" onclick={() => engine.arrange("unlock")} takesFocus />
          <p class="ui-hint">Locked objects stay as they are until you unlock them.</p>
        </section>
      {:else if count > 0}
        {#if frame}
          <section>
            {#key frame.id}<FrameFields {engine} {frame} />{/key}
          </section>
        {/if}
        {#if es.selection.alignable >= MIN_TO_ALIGN}
          <section>
            <h3 class="ui-title">Align</h3>
            <div class="align" role="group" aria-label="Align">
              {#each ALIGN_ITEMS as item (item.command)}
                <Button
                  class="ui-icon-btn"
                  tip={{ label: item.label, key: item.keys }}
                  icon={item.icon}
                  disabled={es.selection.alignable < item.needs}
                  onclick={() => engine.align(item.command)}
                  takesFocus
                />
              {/each}
            </div>
            <label class="check-row" {@attach tooltip(() => ({ label: KEEP_FIRST.label, detail: KEEP_FIRST.detail }))}>
              <input type="checkbox" checked={es.keepFirst} onchange={(e) => engine.setKeepFirst(e.currentTarget.checked)} />
              {KEEP_FIRST.label}
            </label>
          </section>
        {/if}
        {#if hasConnected}
          <section>
            <h3 class="ui-title">Connections</h3>
            <Button class="ui-button" tip={{ label: "Select connected", detail: "Adds everything that lines and arrows connect to the selection" }} icon="connected" iconSize={14} text="Select connected" onclick={() => engine.selectConnected()} takesFocus />
          </section>
        {/if}
        {#if mindmap}
          {#await loadMindmapFields() then { default: MindmapFields }}
            {#if diagram}
              <section>
                <h3 class="ui-title">Colours</h3>
                {#key diagram.id}<MindmapFields {engine} {diagram} open={openRow} onopen={openPopup} {onsay} />{/key}
              </section>
            {/if}
          {/await}
        {/if}
        {#if es.diagramLook}
          <section>
            <h3 class="ui-title">Diagram</h3>
            <ChoiceRow label="Look" items={LOOKS} selected={es.diagramLook === "mixed" ? null : es.diagramLook} onpick={(look) => enqueue(() => engine.setLook(look))} takesFocus />
            {#if diagram}
              <textarea
                class="code"
                aria-label="Mermaid source"
                spellcheck="false"
                bind:value={text}
                onfocus={focus}
                onblur={blur}
                oninput={input}
                {@attach textField()}
              ></textarea>
              {#if long}
                <TooLong message={long} ondiscard={discard} />
              {:else if diagram.error}
                <pre class="error" role="status">{diagram.error}</pre>
              {/if}
              <Button class="ui-button" tip={{ label: "Open editor", detail: "Edits the source in a larger window" }} icon="edit" iconSize={14} text="Open editor" onclick={() => diagram && oneditor(diagram.id)} takesFocus />
              {#if isFlowchart(diagram.source) && !diagram.error}
                <Button class="ui-button" tip={{ label: "Convert to shapes", detail: "Adds the flowchart as shapes and connectors beside the diagram, which stays" }} icon="shapes" iconSize={14} text="Convert to shapes" onclick={() => diagram && onconvert(diagram.id)} takesFocus />
              {/if}
            {/if}
          </section>
        {:else if image}
          <section>
            <h3 class="ui-title">Details</h3>
            <ImageFields {engine} {image} />
          </section>
        {/if}
        {#if strokes}
          <section>
            <h3 class="ui-title">Shapes</h3>
            <Button class="ui-button" tip={{ label: "Tidy up", detail: "Turns strokes that look like shapes into shapes" }} text="Tidy up" onclick={tidyUp} takesFocus />
            {#if nothingFound}
              <p class="ui-hint" role="status">No shape found.</p>
            {/if}
          </section>
        {:else if !es.diagramLook && !image && !selectionStyle.area && !selectionStyle.kind && !selectionStyle.font && es.selection.alignable < MIN_TO_ALIGN}
          <p class="ui-hint footnote">
            Select a Mermaid diagram to see and edit its source here, an image to see its details and name it, or pen strokes to tidy them up
            into shapes.
          </p>
        {/if}
      {:else}
        {#if newStyle.kind}
          {#key context}
            <div class="rows">
              <div class="heading"><h3 class="ui-title">{TOOL_LABELS[es.tool]} <span class="muted">New objects</span></h3></div>
              <StyleRows choice={newStyle} open={openRow} onopen={openPopup} onchange={(changes) => engine.applyStyle(changes)} onpreview={(changes) => engine.previewStyle(changes)} />
            </div>
          {/key}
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
              <Button class="ui-button" tip={{ label: "New room", detail: "Leaves this one and starts an empty one" }} icon="newBoard" iconSize={14} text="New room" onclick={onnew} takesFocus />
              <Button class="ui-button" tip={{ label: "Leave the room", detail: "Goes back to your own board" }} icon="leave" iconSize={14} text="Leave" onclick={onleave} takesFocus />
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

  .align :global(.ui-icon-btn) {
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

  .inspector :global(.quiet) {
    color: var(--ui-text-2);
  }

  .sections {
    flex: 1;
    overflow-y: auto;
  }

  .rows {
    display: flex;
    flex-direction: column;
    padding-bottom: 8px;
  }

  .heading {
    display: flex;
    align-items: baseline;
    gap: 6px;
    min-height: 20px;
    padding: 12px 8px 4px 12px;
  }

  /* A long name takes a second line; what stands beside it keeps its width. */
  .heading :global(h3) {
    flex: 1;
    min-width: 0;
    font-size: 13px;
  }

  .rows + section {
    border-top: 1px solid var(--ui-line);
  }

  section {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 10px 12px 12px;
  }

  section + section {
    border-top: 1px solid var(--ui-line);
  }

  h3 .muted {
    margin-left: 4px;
    font-weight: 400;
  }

  /* Quiet: the accent only in the text, until the pointer is on it. */
  .inspector :global(.share) {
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

  .inspector :global(.share:hover) {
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

  .link :global(.ui-button) {
    min-width: 58px;
  }

  .footnote {
    padding: 10px 12px;
    color: var(--ui-text-3);
  }
</style>
