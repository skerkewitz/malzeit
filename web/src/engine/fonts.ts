// The fonts malzeit brings along (ADR-6J02RJ9Y): four families, each upright and italic in the weights
// 400 to 700, cut from the originals by dev/cut_fonts.py. Every face is two files, `base` with the
// Latin letters and signs nearly every text needs and `ext` with the rest. All of them are loaded
// when the page starts, from the server the page came from, and never by the browser on its own:
// what a text measures must not depend on what happens to be there already.
import holds from "./fonts/fonts.json" with { type: "json" };
import { waitForFonts } from "./fontsReady";
import { toBase64 } from "./picture";
import { FAMILY_NAMES, type FontStyle } from "./text";
import type { TextFont } from "./types";

type Slant = "roman" | "italic";
type FileKey = keyof typeof holds;

const KEYS = Object.keys(holds) as FileKey[];
const partsOf = (key: FileKey) => key.split("-") as [TextFont, Slant, "base" | "ext"];
const weight = "400 700";

/** How long to wait before a file that did not come is asked for again, at first and at most. */
const RETRY = 1000;
const RETRY_MOST = 30_000;

const files = new Map<FileKey, Uint8Array>();
let loading: Promise<void> | null = null;

/** Loads all fonts, once. A file that does not come is asked for again until it does. */
export function loadFonts(): void {
  if (loading) return;
  // Here, as only Vite knows this, and the browser tests load the module without it.
  const urls = import.meta.glob<string>("./fonts/*.woff2", { query: "?url", import: "default", eager: true });
  loading = Promise.all(KEYS.map((key) => loadFile(key, urls[`./fonts/${key}.woff2`]))).then(() => {});
  waitForFonts(loading);
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

async function loadFile(key: FileKey, url: string): Promise<void> {
  const [font, slant] = partsOf(key);
  for (let pause = RETRY; ; pause = Math.min(2 * pause, RETRY_MOST)) {
    try {
      const answer = await fetch(url);
      if (!answer.ok) throw new Error(`${key}: ${answer.status}`);
      const bytes = await answer.arrayBuffer();
      const face = new FontFace(FAMILY_NAMES[font], bytes, { weight, style: slant === "italic" ? "italic" : "normal", unicodeRange: holds[key] });
      await face.load();
      document.fonts.add(face);
      files.set(key, new Uint8Array(bytes));
      return;
    } catch {
      await wait(pause);
    }
  }
}

/** The characters of an image, by the font and slant they are set in. */
export class UsedCharacters {
  private readonly sets = new Map<`${TextFont}-${Slant}`, Set<string>>();

  add(text: string, { family, italic, mono }: FontStyle): void {
    // The system's fonts stay with the system.
    if (!family) return;
    const face = `${mono ? "mono" : family}-${italic ? "italic" : "roman"}` as const;
    let set = this.sets.get(face);
    if (!set) this.sets.set(face, (set = new Set()));
    for (const char of text) set.add(char);
  }

  /** The files these characters are drawn from. What a font does not have comes from the sans one, the
   * next in every list of families (text.ts). */
  files(): FileKey[] {
    const wanted = new Set<FileKey>();
    for (const [face, chars] of this.sets) {
      const slant = face.split("-")[1] as Slant;
      for (const char of chars) {
        const key = [`${face}-base`, `${face}-ext`, `sans-${slant}-base`, `sans-${slant}-ext`].find((k) => holdsChar(k as FileKey, char));
        if (key) wanted.add(key as FileKey);
      }
    }
    return KEYS.filter((key) => wanted.has(key));
  }
}

const spans = new Map<FileKey, [number, number][]>();

/** Whether the file `key` has `char`. */
function holdsChar(key: FileKey, char: string): boolean {
  let known = spans.get(key);
  if (!known) {
    known = holds[key].split(",").map((span) => {
      const [first, last] = span.slice(2).split("-");
      return [parseInt(first, 16), parseInt(last ?? first, 16)];
    });
    spans.set(key, known);
  }
  const code = char.codePointAt(0)!;
  return known.some(([first, last]) => code >= first && code <= last);
}

/** The style sheet that carries the files `keys` in an SVG (board-export spec, "Fonts in an SVG"); ""
 * when none of them is there. */
export function embeddedFonts(keys: readonly FileKey[]): string {
  return keys
    .flatMap((key) => {
      const bytes = files.get(key);
      if (!bytes) return [];
      const [font, slant] = partsOf(key);
      return [`@font-face{font-family:'${FAMILY_NAMES[font]}';font-style:${slant === "italic" ? "italic" : "normal"};font-weight:${weight};unicode-range:${holds[key]};src:url(data:font/woff2;base64,${toBase64(bytes)}) format("woff2")}`];
    })
    .join("\n");
}
