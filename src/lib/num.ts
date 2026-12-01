export type V2 = [number, number];

export const clamp = (x: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, x));

/** A number for TeX: at most `d` decimals, no trailing zeros, no negative zero. */
export function tx(x: number, d = 2): string {
  if (!Number.isFinite(x)) return Number.isNaN(x) ? "?" : x > 0 ? "\\infty" : "-\\infty";
  let s = x.toFixed(d);
  if (s.includes(".")) s = s.replace(/0+$/, "").replace(/\.$/, "");
  return s === "-0" ? "0" : s;
}

/** The same, for running text and readouts, with a real minus sign. */
export function fmt(x: number, d = 2): string {
  if (!Number.isFinite(x)) return Number.isNaN(x) ? "–" : x > 0 ? "∞" : "−∞";
  return tx(x, d).replace("-", "−");
}

/** "+ 3" or "- 3", for stringing terms together in TeX. */
export function signed(x: number, d = 2): string {
  return x < 0 ? `- ${tx(-x, d)}` : `+ ${tx(x, d)}`;
}

/** n evenly spaced values from a to b, both ends included. */
export function linspace(a: number, b: number, n: number): number[] {
  return Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
}
