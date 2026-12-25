import type { IconName } from "./icons";

/** One of a few values to choose from, for ChoiceRow.svelte and ChoiceMenu.svelte. */
export interface Choice<T extends string | number = string> {
  value: T;
  name: string;
  icon?: IconName;
  /** A colour shown as a swatch; "none" for a crossed-out one, "outline" for a ring. */
  swatch?: string;
  /** Its key: at the end of the line in a menu, in the tooltip in a row. */
  key?: string;
  /** The second line of its tooltip in a row. */
  detail?: string;
  /** Its name for screen readers in a row, when `name` alone does not say enough. */
  spoken?: string;
  /** Why it cannot be picked now, for its tooltip in a row: it then shows greyed out. */
  off?: string;
}

/** Choices under a heading. */
export interface ChoiceGroup<T extends string | number = string> {
  name: string;
  items: readonly Choice<T>[];
}
