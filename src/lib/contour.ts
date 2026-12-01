import type { V2 } from "./num";

/**
 * Marching squares: the curve F(x, y) = level inside a window, as a bag of
 * short line segments. Good enough to draw, not to follow.
 */
export function contour(F: (x: number, y: number) => number, level: number, xr: V2, yr: V2, n = 60): [V2, V2][] {
  const xs = Array.from({ length: n + 1 }, (_, i) => xr[0] + ((xr[1] - xr[0]) * i) / n);
  const ys = Array.from({ length: n + 1 }, (_, j) => yr[0] + ((yr[1] - yr[0]) * j) / n);
  const v = xs.map((x) => ys.map((y) => F(x, y) - level));
  const out: [V2, V2][] = [];
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const c = [v[i][j], v[i + 1][j], v[i + 1][j + 1], v[i][j + 1]];
      if (!c.every(Number.isFinite)) continue;
      // A jump across a pole is not a crossing.
      if (Math.max(...c) - Math.min(...c) > 1e6) continue;
      const corner: V2[] = [[xs[i], ys[j]], [xs[i + 1], ys[j]], [xs[i + 1], ys[j + 1]], [xs[i], ys[j + 1]]];
      const cuts: V2[] = [];
      for (let k = 0; k < 4; k++) {
        const a = c[k];
        const b = c[(k + 1) % 4];
        if (a < 0 !== b < 0) {
          const t = a / (a - b);
          const p = corner[k];
          const q = corner[(k + 1) % 4];
          cuts.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]);
        }
      }
      if (cuts.length >= 2) out.push([cuts[0], cuts[1]]);
      if (cuts.length === 4) out.push([cuts[2], cuts[3]]);
    }
  }
  return out;
}
