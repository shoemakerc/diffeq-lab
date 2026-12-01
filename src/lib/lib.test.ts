import { describe, expect, it } from "vitest";
import { contour } from "./contour";
import { compile } from "./expr";
import { fmt, signed, tx } from "./num";
import { march, orbit, solve, through } from "./ode";
import { classify } from "./planar";
import { homogeneous, roots } from "./second";

const run = (src: string, vars: string[], ...args: number[]) => {
  const c = compile(src, vars);
  if (!c.ok) throw new Error(c.error);
  return c.fn(...args);
};

describe("formula parser", () => {
  it("respects precedence and brackets", () => {
    expect(run("1 + 2 * 3", [])).toBe(7);
    expect(run("(1 + 2) * 3", [])).toBe(9);
    expect(run("2 ^ 3 ^ 2", [])).toBe(512);
    expect(run("-x^2", ["x"], 3)).toBe(-9);
    expect(run("2^-1", [])).toBe(0.5);
    expect(run("8 / 2 / 2", [])).toBe(2);
  });

  it("multiplies things written side by side", () => {
    expect(run("2x", ["x", "y"], 3, 0)).toBe(6);
    expect(run("xy", ["x", "y"], 3, 4)).toBe(12);
    expect(run("2x(1 - y)", ["x", "y"], 3, 4)).toBe(-18);
    expect(run("x sin(y)", ["x", "y"], 2, Math.PI / 2)).toBeCloseTo(2);
    expect(run("2x^2", ["x"], 3)).toBe(18);
    expect(run("x - y^2", ["x", "y"], 5, 2)).toBe(1);
  });

  it("knows functions and constants", () => {
    expect(run("exp(1)", [])).toBeCloseTo(Math.E);
    expect(run("e^x", ["x"], 2)).toBeCloseTo(Math.E ** 2);
    expect(run("cos(pi)", [])).toBeCloseTo(-1);
    expect(run("sqrt(abs(-16))", [])).toBe(4);
    expect(run("x − 2·y", ["x", "y"], 5, 1)).toBe(3);
  });

  it("explains what went wrong", () => {
    expect(compile("", ["x"])).toMatchObject({ ok: false });
    expect(compile("2 +", ["x"])).toMatchObject({ ok: false });
    expect(compile("(x", ["x"])).toMatchObject({ ok: false, error: "Missing a closing bracket" });
    expect(compile("x + q", ["x"])).toMatchObject({ ok: false, error: "Unknown name “q”" });
    expect(compile("sin x", ["x"])).toMatchObject({ ok: false });
    expect(compile("x )", ["x"])).toMatchObject({ ok: false });
  });
});

describe("numerical methods", () => {
  const f = (_: number, y: number) => y;
  const errorAt = (method: "euler" | "heun" | "rk4", n: number) =>
    Math.abs(march(f, 0, 1, 1 / n, n, method).at(-1)![1] - Math.E);

  it("takes Euler steps by the textbook recipe", () => {
    const pts = march((x, y) => x + y, 0, 1, 0.1, 2, "euler");
    expect(pts[1][1]).toBeCloseTo(1.1);
    expect(pts[2][1]).toBeCloseTo(1.22);
  });

  it("converges at orders one, two and four", () => {
    expect(errorAt("euler", 64) / errorAt("euler", 128)).toBeCloseTo(2, 0);
    expect(errorAt("heun", 64) / errorAt("heun", 128)).toBeCloseTo(4, 0);
    expect(errorAt("rk4", 16) / errorAt("rk4", 32)).toBeCloseTo(16, 0);
  });

  it("follows a solution curve both ways through a point", () => {
    const pts = through((x, y) => x - y, [0, 1], [-2, 3], [-3, 3]);
    const exact = (x: number) => x - 1 + 2 * Math.exp(-x);
    expect(pts[0][0]).toBeLessThan(-0.5);
    expect(pts.at(-1)![0]).toBeGreaterThan(2.9);
    for (const [x, y] of pts.filter((_, i) => i % 50 === 0)) expect(y).toBeCloseTo(exact(x), 4);
  });

  it("stops a curve where the slope turns vertical", () => {
    const pts = through((x, y) => -x / y, [0, 2], [-3, 3], [-3, 3]);
    for (const [x, y] of pts) expect(Math.hypot(x, y)).toBeCloseTo(2, 2);
    expect(pts.at(-1)![1]).toBeGreaterThan(-0.1);
  });

  it("solves the undamped oscillator", () => {
    const rows = solve((_, [x, v]) => [v, -x], [1, 0], Math.PI, 0.01);
    const last = rows.at(-1)!;
    expect(last[1]).toBeCloseTo(-1, 3);
    expect(last[2]).toBeCloseTo(0, 2);
  });

  it("keeps a centre's orbit closed", () => {
    const pts = orbit(([x, y]) => [y, -x], [1, 0], [-2, 2], [-2, 2], 2 * Math.PI, 0.01);
    expect(pts.at(-1)![0]).toBeCloseTo(1, 4);
    expect(pts.at(-1)![1]).toBeCloseTo(0, 2);
  });
});

describe("contours", () => {
  it("traces the unit circle", () => {
    const segs = contour((x, y) => x * x + y * y, 1, [-2, 2], [-2, 2], 40);
    expect(segs.length).toBeGreaterThan(40);
    for (const [a, b] of segs) {
      expect(Math.hypot(...a)).toBeCloseTo(1, 1);
      expect(Math.hypot(...b)).toBeCloseTo(1, 1);
    }
  });
});

describe("number formatting", () => {
  it("drops trailing zeros and negative zero", () => {
    expect(tx(1.5)).toBe("1.5");
    expect(tx(10)).toBe("10");
    expect(tx(-0.001)).toBe("0");
    expect(tx(2.005, 1)).toBe("2");
    expect(fmt(-1.25)).toBe("−1.25");
    expect(signed(-2)).toBe("- 2");
    expect(signed(0.5)).toBe("+ 0.5");
  });
});

describe("second-order solutions", () => {
  const cases: [number, number][] = [[3, 2], [2, 1], [2, 5], [0, 4], [-1, -2], [0.4, 9]];
  it.each(cases)("solves y″ + %sy′ + %sy = 0 from any start", (b, c) => {
    const y = homogeneous(roots(b, c), 1.5, -0.5);
    const h = 1e-4;
    expect(y(0)).toBeCloseTo(1.5, 9);
    expect((y(h) - y(-h)) / (2 * h)).toBeCloseTo(-0.5, 5);
    for (const t of [0.3, 1, 2.2]) {
      const d1 = (y(t + h) - y(t - h)) / (2 * h);
      const d2 = (y(t + h) - 2 * y(t) + y(t - h)) / (h * h);
      expect(d2 + b * d1 + c * y(t)).toBeCloseTo(0, 4);
    }
  });

  it("sorts roots into the three cases", () => {
    expect(roots(3, 2)).toEqual({ kind: "real", r1: -2, r2: -1 });
    expect(roots(2, 1)).toEqual({ kind: "repeated", r: -1 });
    expect(roots(2, 5)).toEqual({ kind: "complex", re: -1, im: 2 });
  });
});

describe("phase-plane classification", () => {
  it("names each kind of equilibrium", () => {
    expect(classify([[1, 1], [4, 1]]).kind).toBe("saddle");
    expect(classify([[-2, 1], [1, -2]]).kind).toBe("sink");
    expect(classify([[2, 0.5], [0.5, 1]]).kind).toBe("source");
    expect(classify([[-0.5, -2], [2, -0.5]]).kind).toBe("spiral sink");
    expect(classify([[0.3, -1.5], [1.5, 0.3]]).kind).toBe("spiral source");
    expect(classify([[1, -2], [2.5, -1]]).kind).toBe("centre");
    expect(classify([[1, 2], [2, 4]]).kind).toBe("degenerate");
  });

  it("finds eigenvector lines that the matrix really does preserve", () => {
    const A: [[number, number], [number, number]] = [[1, 1], [4, 1]];
    const { lines } = classify(A);
    expect(lines.map((l) => l.value)).toEqual([-1, 3]);
    for (const { value, dir } of lines) {
      expect(A[0][0] * dir[0] + A[0][1] * dir[1]).toBeCloseTo(value * dir[0]);
      expect(A[1][0] * dir[0] + A[1][1] * dir[1]).toBeCloseTo(value * dir[1]);
    }
  });

  it("gives one line for a defective matrix and none for a multiple of the identity", () => {
    expect(classify([[-1, 1], [0, -1]]).lines).toHaveLength(1);
    expect(classify([[2, 0], [0, 2]]).lines).toHaveLength(0);
  });
});
