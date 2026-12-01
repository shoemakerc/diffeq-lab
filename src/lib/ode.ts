import type { V2 } from "./num";

/** The right-hand side of y′ = f(x, y). */
export type Slope = (x: number, y: number) => number;
/** The right-hand side of an autonomous system in the plane. */
export type Field = (p: V2) => V2;
/** The right-hand side of a system of any size, with time. */
export type Rhs = (t: number, p: number[]) => number[];

export type Method = "euler" | "heun" | "rk4";

/** One step of size h for y′ = f(x, y), by any of three methods. */
export function step(f: Slope, x: number, y: number, h: number, method: Method = "rk4"): number {
  const k1 = f(x, y);
  if (method === "euler") return y + h * k1;
  if (method === "heun") return y + (h / 2) * (k1 + f(x + h, y + h * k1));
  const k2 = f(x + h / 2, y + (h / 2) * k1);
  const k3 = f(x + h / 2, y + (h / 2) * k2);
  const k4 = f(x + h, y + h * k3);
  return y + (h / 6) * (k1 + 2 * k2 + 2 * k3 + k4);
}

/** n steps of size h from (x0, y0): the points a numerical method actually visits. */
export function march(f: Slope, x0: number, y0: number, h: number, n: number, method: Method = "rk4"): V2[] {
  const out: V2[] = [[x0, y0]];
  let y = y0;
  for (let i = 0; i < n; i++) {
    y = step(f, x0 + i * h, y, h, method);
    out.push([x0 + (i + 1) * h, y]);
  }
  return out;
}

/**
 * The solution curve of y′ = f(x, y) through a point, followed both ways until
 * it leaves the window or turns vertical. Steps are even along the curve as it
 * appears on screen, so steep stretches get as many points as flat ones.
 */
export function through(f: Slope, at: V2, xr: V2, yr: V2): V2[] {
  const ax = xr[1] - xr[0];
  const ay = yr[1] - yr[0];
  const ds = 1 / 400;
  const dir = (x: number, y: number, sign: number): V2 | null => {
    const s = (f(x, y) * ax) / ay;
    if (!Number.isFinite(s) || Math.abs(s) > 400) return null;
    const n = Math.hypot(1, s);
    return [(sign * ax) / n, (sign * s * ay) / n];
  };
  const walk = (sign: number): V2[] => {
    const out: V2[] = [];
    let [x, y] = at;
    for (let i = 0; i < 3000; i++) {
      const k1 = dir(x, y, sign);
      if (!k1) break;
      const k2 = dir(x + (ds / 2) * k1[0], y + (ds / 2) * k1[1], sign);
      if (!k2) break;
      const k3 = dir(x + (ds / 2) * k2[0], y + (ds / 2) * k2[1], sign);
      if (!k3) break;
      const k4 = dir(x + ds * k3[0], y + ds * k3[1], sign);
      if (!k4) break;
      x += (ds / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]);
      y += (ds / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]);
      out.push([x, y]);
      if (x < xr[0] || x > xr[1] || y < yr[0] - ay / 2 || y > yr[1] + ay / 2) break;
    }
    return out;
  };
  return [...walk(-1).reverse(), at, ...walk(1)];
}

/** One RK4 step for a system. */
export function rk4(F: Rhs, t: number, p: number[], h: number): number[] {
  const add = (a: number[], b: number[], s: number) => a.map((v, i) => v + s * b[i]);
  const k1 = F(t, p);
  const k2 = F(t + h / 2, add(p, k1, h / 2));
  const k3 = F(t + h / 2, add(p, k2, h / 2));
  const k4 = F(t + h, add(p, k3, h));
  return p.map((v, i) => v + (h / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
}

/** A system solved from t = 0 to tEnd: rows of [t, p₀, p₁, …]. */
export function solve(F: Rhs, p0: number[], tEnd: number, h: number): number[][] {
  const n = Math.round(tEnd / h);
  const out: number[][] = [[0, ...p0]];
  let p = p0;
  for (let i = 0; i < n; i++) {
    p = rk4(F, i * h, p, h);
    if (!p.every(Number.isFinite)) break;
    out.push([(i + 1) * h, ...p]);
  }
  return out;
}

/**
 * A trajectory in the phase plane, from p0 for `time` units (backwards when
 * h is negative), stopping once it is well outside the window or has come to
 * rest.
 */
export function orbit(F: Field, p0: V2, xr: V2, yr: V2, time = 30, h = 0.02): V2[] {
  const out: V2[] = [p0];
  const mx = (xr[1] - xr[0]) * 0.75;
  const my = (yr[1] - yr[0]) * 0.75;
  const G: Rhs = (_, p) => F(p as V2);
  let p: number[] = p0;
  const n = Math.round(time / Math.abs(h));
  for (let i = 0; i < n; i++) {
    p = rk4(G, 0, p, h);
    if (!Number.isFinite(p[0]) || !Number.isFinite(p[1])) break;
    out.push([p[0], p[1]]);
    if (p[0] < xr[0] - mx || p[0] > xr[1] + mx || p[1] < yr[0] - my || p[1] > yr[1] + my) break;
  }
  return out;
}
