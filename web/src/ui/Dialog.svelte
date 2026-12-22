<script lang="ts" generics="T">
  // A modal dialog with its title: it opens when it is put on the page. The page behind is dimmed
  // and takes no clicks or keys. `answer`, which the content gets, closes the dialog and gives
  // `onanswer` what the user chose, so that the focus is back on the page by then; Escape gives
  // the answer `onescape`, or does nothing without one. global.css has the look.
  import { onMount, type Snippet } from "svelte";

  let {
    title,
    onescape,
    onanswer = () => {},
    class: look = "ui-dialog",
    element = $bindable(),
    header,
    children,
  }: {
    title: string;
    onescape?: NoInfer<T>;
    onanswer?: (value: T) => void;
    class?: string;
    /** The <dialog> itself, for one that moves. */
    element?: HTMLDialogElement | undefined;
    /** What stands around the title, such as a bar to move the dialog by; gets the title. */
    header?: Snippet<[Snippet, (value: T) => void]>;
    children: Snippet<[(value: T) => void]>;
  } = $props();

  const id = $props.id();

  onMount(() => element?.showModal());

  function answer(value: T): void {
    element?.close();
    onanswer(value);
  }

  function escape(e: Event): void {
    e.preventDefault();
    if (onescape !== undefined) answer(onescape);
  }
</script>

{#snippet heading()}<h2 id="{id}-title">{title}</h2>{/snippet}

<dialog class={look} bind:this={element} aria-labelledby="{id}-title" oncancel={escape}>
  {#if header}{@render header(heading, answer)}{:else}{@render heading()}{/if}
  {@render children(answer)}
</dialog>
