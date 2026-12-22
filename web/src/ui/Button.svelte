<script lang="ts">
  // The button of every control: an icon, a text or what its children draw, with its tooltip.
  // A click leaves the focus where it is, so that it does not end the text being written. Its
  // look is its class (`ui-icon-btn`, `ui-text-btn` and the others in global.css). Attributes
  // such as `aria-pressed` and `disabled` go to the <button> as they are.
  import type { Snippet } from "svelte";
  import type { HTMLButtonAttributes } from "svelte/elements";
  import Icon from "./Icon.svelte";
  import type { IconName } from "./icons";
  import { keepFocus } from "./keepFocus";
  import { tooltip, type Tip } from "./tooltip.svelte";

  interface Props extends Omit<HTMLButtonAttributes, "name" | "type" | "title" | "aria-label" | "onmousedown"> {
    tip?: Tip | undefined;
    icon?: IconName | undefined;
    iconSize?: number;
    /** The words on the button, after the icon; they are its name as well. */
    text?: string | undefined;
    /** The name for screen readers when the button has no `text` and it is not the tooltip's. */
    name?: string | undefined;
    /** Lets a click take the focus, for a button that ends the writing in a field beside it. */
    takesFocus?: boolean;
    children?: Snippet;
  }

  let { tip, icon, iconSize = 16, text, name, takesFocus = false, children, ...rest }: Props = $props();
  let label = $derived(name ?? (text === undefined ? tip?.label : undefined));
</script>

<button type="button" {...rest} aria-label={label} {@attach tooltip(() => tip)} onmousedown={takesFocus ? undefined : keepFocus}>
  {#if icon}<Icon name={icon} size={iconSize} />{/if}{text}{@render children?.()}
</button>
