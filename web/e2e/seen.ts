// What a person sees at places of the page or of a picture, as colours.
import { expect, type Page } from "@playwright/test";

/** The colours a person sees at `places` of the page, with all layers mixed. */
export async function seen(page: Page, places: [number, number][]): Promise<string[]> {
  const shot = (await page.screenshot({ animations: "disabled" })).toString("base64");
  return colours(page, `data:image/png;base64,${shot}`, places, page.viewportSize()!.width);
}

/** The colours of the picture `url` at `places`, when it is shown `width` wide. */
export function colours(page: Page, url: string, places: [number, number][], width: number): Promise<string[]> {
  return page.evaluate(
    async ([url, places, width]) => {
      const image = new Image();
      image.src = url;
      await image.decode();
      const canvas = Object.assign(document.createElement("canvas"), { width: image.naturalWidth, height: image.naturalHeight });
      const ctx = canvas.getContext("2d")!;
      ctx.drawImage(image, 0, 0);
      const scale = image.naturalWidth / width;
      return places.map(([x, y]) => "#" + [...ctx.getImageData(Math.round(x * scale), Math.round(y * scale), 1, 1).data.slice(0, 3)].map((v) => v.toString(16).padStart(2, "0")).join(""));
    },
    [url, places, width] as const,
  );
}

/** Whether two colours are the same but for rounding. */
export function expectNear(colors: string[], wanted: string[]): void {
  const channels = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const off = colors.map((c, i) => Math.max(...channels(c).map((v, k) => Math.abs(v - channels(wanted[i]!)[k]!))));
  expect(Math.max(...off), `${colors.join(" ")} against ${wanted.join(" ")}`).toBeLessThanOrEqual(2);
}
