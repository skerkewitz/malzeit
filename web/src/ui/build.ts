// Which malzeit this page is, stamped in by vite.config.ts when it was built (page-layout spec,
// "The version in the menu").

export interface Build {
  /** The version in web/package.json, such as "0.3.1". */
  version: string;
  /** The short hash of the commit, or "dev" when there is none. */
  commit: string;
  /** When it was built, as "2026-12-20T21:40Z", or "" for the dev server. */
  built: string;
}

declare const __MALZEIT_BUILD__: Build;

export const BUILD: Build = __MALZEIT_BUILD__;

/** The server's info page, told which build this page is: a tab opened before an upgrade keeps
 * its old app, and the info page shows the two side by side when they differ. */
export function infoUrl(build: Build): string {
  return `/info?${new URLSearchParams({ ...build })}`;
}

/** The user guide on GitHub Pages, for the newest release (ADR-6J5DG0ZB). Only a click opens it: malzeit asks no other host
 * for anything by itself. */
export const GUIDE_URL = "https://skerkewitz.github.io/malzeit/";
