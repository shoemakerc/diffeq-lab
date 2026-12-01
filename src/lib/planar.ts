import { type V2, tx } from "./num";

/** A 2×2 matrix as rows: [[a, b], [c, d]]. */
export type M2 = [[number, number], [number, number]];

export type Kind = "saddle" | "sink" | "source" | "spiral sink" | "spiral source" | "centre" | "degenerate";

export interface Portrait {
  tr: number;
  det: number;
  disc: number;
  kind: Kind;
  /** The eigenvalues, written out in TeX. */
  lambda: string;
  /** Real eigenvalues with a direction for each, where they exist. */
  lines: { value: number; dir: V2 }[];
  /** One sentence on what solutions do. */
  story: string;
}

const EPS = 1e-9;

/** Everything the trace and determinant say about x′ = Ax. */
export function classify(A: M2): Portrait {
  const [[a, b], [c, d]] = A;
  const tr = a + d;
  const det = a * d - b * c;
  const disc = tr * tr - 4 * det;
  const lines: Portrait["lines"] = [];
  let lambda: string;

  if (disc < -EPS) {
    const im = Math.sqrt(-disc) / 2;
    lambda = Math.abs(tr) < EPS ? `\\lambda = \\pm ${tx(im)}i` : `\\lambda = ${tx(tr / 2)} \\pm ${tx(im)}i`;
  } else {
    const root = Math.sqrt(Math.max(0, disc));
    const values = root < 1e-6 ? [tr / 2] : [(tr - root) / 2, (tr + root) / 2];
    for (const value of values) {
      // (A − λI)v = 0: read v off whichever row is not all zeros.
      let dir: V2 | null = Math.hypot(b, value - a) > 1e-6 ? [b, value - a] : Math.hypot(value - d, c) > 1e-6 ? [value - d, c] : null;
      if (dir) {
        const n = Math.hypot(...dir);
        dir = [dir[0] / n, dir[1] / n];
        lines.push({ value, dir });
      }
    }
    lambda = values.length === 1 ? `\\lambda = ${tx(values[0])} \\text{ (twice)}` : `\\lambda = ${tx(values[0])},\\ ${tx(values[1])}`;
  }

  let kind: Kind;
  let story: string;
  if (det < -EPS) {
    kind = "saddle";
    story = "One eigenvalue of each sign. Solutions come in along one eigenvector line and are thrown out along the other; almost every one ends up leaving.";
  } else if (Math.abs(det) <= EPS) {
    kind = "degenerate";
    story = "A zero eigenvalue: a whole line of equilibria. This is the boundary between a saddle and a node.";
  } else if (disc < -EPS) {
    if (Math.abs(tr) < EPS) {
      kind = "centre";
      story = "Purely imaginary eigenvalues. Every solution is a closed loop, repeated for ever: the undamped oscillator.";
    } else if (tr < 0) {
      kind = "spiral sink";
      story = "Complex eigenvalues with negative real part. Solutions wind in to the origin: a damped oscillation.";
    } else {
      kind = "spiral source";
      story = "Complex eigenvalues with positive real part. Solutions wind outward: an oscillation that grows.";
    }
  } else if (tr < 0) {
    kind = "sink";
    story = "Two negative eigenvalues. Everything decays to the origin, arriving along the line of the eigenvalue nearer zero, which is the slow one.";
  } else {
    kind = "source";
    story = "Two positive eigenvalues. Everything leaves the origin.";
  }
  return { tr, det, disc, kind, lambda, lines, story };
}

/** The velocity field p ↦ Ap. */
export const linearField = (A: M2) => ([x, y]: V2): V2 => [A[0][0] * x + A[0][1] * y, A[1][0] * x + A[1][1] * y];
