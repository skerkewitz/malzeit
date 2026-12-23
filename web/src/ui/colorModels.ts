// The ways the colour picker writes a colour (drawing-style spec, "The colour picker"): the wheel
// works in hue, saturation and brightness, the fields in hex, RGB and HSL.
import { colorIn } from "../engine";

export type Triple = [number, number, number];

/** "#rrggbb" of red, green and blue from 0 to 255. */
export const hexOfRgb = (rgb: Triple): string => `#${rgb.map((c) => Math.round(c).toString(16).padStart(2, "0")).join("")}`;

/** The hue in degrees, and the largest and smallest channel from 0 to 1; null for a grey. */
function hueOf([r, g, b]: Triple): number | null {
  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);
  if (d === 0) return null;
  const h = max === r ? (g - b) / d : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return (h * 60 + 360) % 360;
}

/** Hue in degrees, saturation and brightness from 0 to 1. A grey has no hue and black no
 * saturation either: they keep those of `last`, so that the wheel's knob stays where it was. */
export function hsvOfRgb(rgb: Triple, last: Triple = [0, 0, 0]): Triple {
  const max = Math.max(...rgb) / 255;
  const min = Math.min(...rgb) / 255;
  return [hueOf(rgb) ?? last[0], max === 0 ? last[1] : (max - min) / max, max];
}

export function rgbOfHsv([h, s, v]: Triple): Triple {
  const channel = (n: number) => {
    const k = (n + h / 60) % 6;
    return Math.round(255 * (v - v * s * Math.max(0, Math.min(k, 4 - k, 1))));
  };
  return [channel(5), channel(3), channel(1)];
}

/** Hue in whole degrees, saturation and lightness in whole percent, as CSS writes them. */
export function hslOfRgb(rgb: Triple, hue = 0): Triple {
  const max = Math.max(...rgb) / 255;
  const min = Math.min(...rgb) / 255;
  const l = (max + min) / 2;
  const s = max === min ? 0 : (max - min) / (1 - Math.abs(2 * l - 1));
  return [Math.round(hueOf(rgb) ?? hue) % 360, Math.round(s * 100), Math.round(l * 100)];
}

export function rgbOfHsl([h, s, l]: Triple): Triple {
  const light = l / 100;
  const v = light + (s / 100) * Math.min(light, 1 - light);
  return rgbOfHsv([h, v === 0 ? 0 : 2 * (1 - light / v), v]);
}

/** A colour typed or pasted as #rgb, #rrggbb, #rrggbbaa, with or without the #, or as rgb(…) or
 * rgba(…), as objects hold it; null for anything else. */
export function typedColor(text: string): string | null {
  const typed = text.trim().toLowerCase();
  const hex = typed.replace(/^#/, "");
  if (/^[0-9a-f]{3}$/.test(hex)) return colorIn(`#${hex.replace(/./g, "$&$&")}`);
  if (/^[0-9a-f]+$/.test(hex)) return colorIn(`#${hex}`);
  const parts = /^rgba?\(\s*(\d{1,3})[\s,]+(\d{1,3})[\s,]+(\d{1,3})(?:\s*[,/]\s*([\d.]+)(%?))?\s*\)$/.exec(typed);
  if (!parts) return null;
  const rgb = parts.slice(1, 4).map(Number) as Triple;
  const alpha = parts[4] === undefined ? 1 : Number(parts[4]) / (parts[5] ? 100 : 1);
  if (rgb.some((c) => c > 255) || !(alpha >= 0 && alpha <= 1)) return null;
  return colorIn(hexOfRgb(rgb) + Math.round(alpha * 255).toString(16).padStart(2, "0"));
}
