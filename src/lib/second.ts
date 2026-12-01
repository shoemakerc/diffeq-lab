import { tx } from "./num";

/** The roots of r² + br + c = 0, sorted into the three cases that matter. */
export type Roots =
  | { kind: "real"; r1: number; r2: number }
  | { kind: "repeated"; r: number }
  | { kind: "complex"; re: number; im: number };

export function roots(b: number, c: number): Roots {
  const disc = b * b - 4 * c;
  if (Math.abs(disc) < 1e-9) return { kind: "repeated", r: -b / 2 };
  if (disc > 0) return { kind: "real", r1: (-b - Math.sqrt(disc)) / 2, r2: (-b + Math.sqrt(disc)) / 2 };
  return { kind: "complex", re: -b / 2, im: Math.sqrt(-disc) / 2 };
}

/** The solution of y″ + by′ + cy = 0 with y(0) = y0 and y′(0) = v0. */
export function homogeneous(rt: Roots, y0 = 1, v0 = 0): (t: number) => number {
  if (rt.kind === "real") {
    const { r1, r2 } = rt;
    const c1 = (v0 - r2 * y0) / (r1 - r2);
    const c2 = y0 - c1;
    return (t) => c1 * Math.exp(r1 * t) + c2 * Math.exp(r2 * t);
  }
  if (rt.kind === "repeated") {
    const { r } = rt;
    return (t) => (y0 + (v0 - r * y0) * t) * Math.exp(r * t);
  }
  const { re, im } = rt;
  const c2 = (v0 - re * y0) / im;
  return (t) => Math.exp(re * t) * (y0 * Math.cos(im * t) + c2 * Math.sin(im * t));
}

/** "+ 3y", "- y" and so on: a term to append in TeX, or nothing when the coefficient is zero. */
export function term(coef: number, body: string, d = 2): string {
  if (Math.abs(coef) < 1e-9) return "";
  const size = Math.abs(Math.abs(coef) - 1) < 1e-9 ? "" : tx(Math.abs(coef), d);
  return ` ${coef < 0 ? "-" : "+"} ${size}${body}`;
}

/** e^{rt} in TeX, tidied for r = 0 and r = ±1. */
export function expTex(r: number, v = "t", d = 2): string {
  if (Math.abs(r) < 1e-9) return "";
  if (Math.abs(r - 1) < 1e-9) return `e^{${v}}`;
  if (Math.abs(r + 1) < 1e-9) return `e^{-${v}}`;
  return `e^{${tx(r, d)}${v}}`;
}

/** The general solution for a set of roots, written out in TeX. */
export function generalTex(rt: Roots, y = "y"): string {
  const k = (x: number) => (Math.abs(x - 1) < 1e-9 ? "" : tx(x));
  if (rt.kind === "real") return `${y} = C_1${expTex(rt.r1)} + C_2${expTex(rt.r2)}`;
  if (rt.kind === "repeated") return `${y} = (C_1 + C_2t)${expTex(rt.r)}`;
  const trig = `C_1\\cos ${k(rt.im)}t + C_2\\sin ${k(rt.im)}t`;
  return Math.abs(rt.re) < 1e-9 ? `${y} = ${trig}` : `${y} = ${expTex(rt.re)}\\left(${trig}\\right)`;
}

/** Tidies a run of terms built with `term` so it can open an expression: no leading plus, and 0 if nothing is left. */
export function lead(terms: string): string {
  const t = terms.trim();
  if (!t) return "0";
  return t.startsWith("+ ") ? t.slice(2) : t.startsWith("- ") ? `-${t.slice(2)}` : t;
}
