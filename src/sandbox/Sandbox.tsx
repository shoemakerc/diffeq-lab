import { useEffect, useMemo, useState } from "react";
import { Curve, Dot, Plot, Segments, SlopeField, VecField } from "../components/Plot";
import { Check, Segmented } from "../components/ui";
import { contour } from "../lib/contour";
import { cx } from "../lib/cx";
import { compile } from "../lib/expr";
import type { V2 } from "../lib/num";
import { orbit, through } from "../lib/ode";

type Mode = "one" | "system";
type Window = [string, string, string, string];

interface Saved {
  mode: Mode;
  slope: string;
  fx: string;
  fy: string;
  oneWindow: Window;
  systemWindow: Window;
}

const KEY = "diffeq-lab:sandbox";
const DEFAULTS: Saved = {
  mode: "one",
  slope: "x - y^2",
  fx: "y",
  fy: "-sin(x) - 0.2y",
  oneWindow: ["-4", "4", "-3", "3"],
  systemWindow: ["-7", "7", "-4", "4"],
};

const ONE_EXAMPLES: { label: string; slope: string; window: Window }[] = [
  { label: "x − y²", slope: "x - y^2", window: ["-4", "4", "-3", "3"] },
  { label: "sin(x) − y", slope: "sin(x) - y", window: ["-6", "6", "-3", "3"] },
  { label: "y(2 − y)", slope: "y(2 - y)", window: ["-2", "6", "-1", "3"] },
  { label: "cos(xy)", slope: "cos(xy)", window: ["-5", "5", "-4", "4"] },
  { label: "x² − y²", slope: "x^2 - y^2", window: ["-3", "3", "-3", "3"] },
  { label: "y − x e^(−x)", slope: "y - x exp(-x)", window: ["-2", "4", "-3", "3"] },
];

const SYSTEM_EXAMPLES: { label: string; fx: string; fy: string; window: Window }[] = [
  { label: "Damped pendulum", fx: "y", fy: "-sin(x) - 0.2y", window: ["-7", "7", "-4", "4"] },
  { label: "Van der Pol", fx: "y", fy: "(1 - x^2)y - x", window: ["-4", "4", "-4", "4"] },
  { label: "Competing species", fx: "x(3 - x - 2y)", fy: "y(2 - x - y)", window: ["0", "4", "0", "3"] },
  { label: "Predator and prey", fx: "x(1 - 0.5y)", fy: "y(0.25x - 0.75)", window: ["0", "10", "0", "6"] },
  { label: "Linear saddle", fx: "x + y", fy: "4x + y", window: ["-4", "4", "-4", "4"] },
  { label: "Duffing", fx: "y", fy: "x - x^3 - 0.15y", window: ["-2.5", "2.5", "-2", "2"] },
];

function load(): Saved {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "null");
    return raw && typeof raw === "object" ? { ...DEFAULTS, ...raw } : DEFAULTS;
  } catch {
    return DEFAULTS;
  }
}

/** Turns the four typed bounds into a window, if they make one. */
function readWindow(w: Window): { x: V2; y: V2 } | null {
  const [x0, x1, y0, y1] = w.map(Number);
  if (![x0, x1, y0, y1].every(Number.isFinite) || w.some((s) => s.trim() === "")) return null;
  if (x1 - x0 < 1e-6 || y1 - y0 < 1e-6) return null;
  return { x: [x0, x1], y: [y0, y1] };
}

export function Sandbox({ headingRef }: { headingRef: React.RefObject<HTMLHeadingElement | null> }) {
  const [saved, setSaved] = useState<Saved>(load);
  const [seeds, setSeeds] = useState<V2[]>([]);
  const [marks, setMarks] = useState(false);
  const { mode, slope, fx, fy } = saved;
  const windowText = mode === "one" ? saved.oneWindow : saved.systemWindow;
  const update = (patch: Partial<Saved>) => setSaved((s) => ({ ...s, ...patch }));

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(saved));
    } catch {
      // Private browsing: nothing is kept.
    }
  }, [saved]);

  // Keep drawing in the last good window while a bound is half-typed.
  const typed = readWindow(windowText);
  const [lastGood, setLastGood] = useState(() => typed ?? { x: [-4, 4] as V2, y: [-3, 3] as V2 });
  if (typed && (typed.x[0] !== lastGood.x[0] || typed.x[1] !== lastGood.x[1] || typed.y[0] !== lastGood.y[0] || typed.y[1] !== lastGood.y[1])) setLastGood(typed);
  const win = typed ?? lastGood;
  const [X, Y] = [win.x, win.y];
  const winKey = [...X, ...Y].join(",");

  const one = useMemo(() => compile(slope, ["x", "y"]), [slope]);
  const sx = useMemo(() => compile(fx, ["x", "y"]), [fx]);
  const sy = useMemo(() => compile(fy, ["x", "y"]), [fy]);
  const ready = mode === "one" ? one.ok : sx.ok && sy.ok;

  const curves = useMemo(() => {
    if (mode === "one") return one.ok ? seeds.map((p) => ({ fwd: through(one.fn, p, X, Y), back: [] as V2[] })) : [];
    if (!sx.ok || !sy.ok) return [];
    const F = ([x, y]: V2): V2 => [sx.fn(x, y), sy.fn(x, y)];
    return seeds.map((p) => ({ fwd: orbit(F, p, X, Y, 40, 0.01), back: orbit(F, p, X, Y, 15, -0.01) }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, one, sx, sy, seeds, winKey]);

  const zeroCurves = useMemo(() => {
    if (!marks || !ready) return [];
    if (mode === "one") return one.ok ? [contour(one.fn, 0, X, Y, 90)] : [];
    return sx.ok && sy.ok ? [contour(sx.fn, 0, X, Y, 90), contour(sy.fn, 0, X, Y, 90)] : [];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [marks, ready, mode, one, sx, sy, winKey]);

  const pick = (p: V2, phase: "down" | "move") => setSeeds((s) => (phase === "down" ? [...s.slice(-11), p] : [...s.slice(0, -1), p]));
  const setBound = (i: number, v: string) => {
    const next = [...windowText] as Window;
    next[i] = v;
    update(mode === "one" ? { oneWindow: next } : { systemWindow: next });
  };
  const error = mode === "one" ? (one.ok ? null : one.error) : !sx.ok ? `x′: ${sx.error}` : !sy.ok ? `y′: ${sy.error}` : null;

  return (
    <>
      <header className="sandbox-head">
        <p className="kicker">Sandbox</p>
        <h1 ref={headingRef} tabIndex={-1}>
          Draw your own
        </h1>
        <p className="dek">Type a first-order equation or a system of two, then click in the picture to start solutions.</p>
      </header>
      <div className="sandbox">
        <div>
          <Plot x={X} y={Y} ratio={0.78} xLabel="x" yLabel="y" onPick={ready ? pick : undefined} label={mode === "one" ? `Slope field of y prime equals ${slope}` : `Phase plane of x prime equals ${fx}, y prime equals ${fy}`}>
            {mode === "one" && one.ok && <SlopeField f={one.fn} nx={28} />}
            {mode === "system" && sx.ok && sy.ok && <VecField F={([x, y]) => [sx.fn(x, y), sy.fn(x, y)]} nx={21} />}
            {zeroCurves.map((segs, i) => (
              <Segments key={i} segs={segs} tone={i === 0 ? "4" : "2"} />
            ))}
            {curves.map((c, i) => (
              <g key={i}>
                <Curve pts={c.back} tone="1" dashed weight="thin" />
                <Curve pts={c.fwd} tone="1" weight={i === curves.length - 1 ? "bold" : "normal"} />
              </g>
            ))}
            {ready && seeds.map((p, i) => <Dot key={i} at={p} tone="1" r={3.5} />)}
          </Plot>
          {marks && ready && (
            <ul className="legend">
              {mode === "one" ? (
                <li className="ink-4">
                  <i /> slope zero
                </li>
              ) : (
                <>
                  <li className="ink-4">
                    <i /> x′ = 0
                  </li>
                  <li className="ink-2">
                    <i /> y′ = 0
                  </li>
                </>
              )}
            </ul>
          )}
        </div>

        <div className="sandbox-panel">
          <Segmented
            label="Kind of problem"
            value={mode}
            onChange={(v) => {
              update({ mode: v });
              setSeeds([]);
            }}
            options={[
              { value: "one", label: "One equation" },
              { value: "system", label: "System of two" },
            ]}
          />

          {mode === "one" ? (
            <label className="field">
              <span className="field-label">Equation</span>
              <span className="formula">
                <span>y′ =</span>
                <input type="text" className={cx(!one.ok && "bad")} value={slope} spellCheck={false} autoCapitalize="off" onChange={(e) => update({ slope: e.target.value })} aria-label="Right-hand side of y prime" />
              </span>
            </label>
          ) : (
            <div className="field">
              <span className="field-label">System</span>
              <label className="formula">
                <span>x′ =</span>
                <input type="text" className={cx(!sx.ok && "bad")} value={fx} spellCheck={false} autoCapitalize="off" onChange={(e) => update({ fx: e.target.value })} aria-label="Right-hand side of x prime" />
              </label>
              <label className="formula">
                <span>y′ =</span>
                <input type="text" className={cx(!sy.ok && "bad")} value={fy} spellCheck={false} autoCapitalize="off" onChange={(e) => update({ fy: e.target.value })} aria-label="Right-hand side of y prime" />
              </label>
            </div>
          )}
          <p className={cx("note", error && "bad")} aria-live="polite">
            {error ?? (seeds.length === 0 ? "Click in the picture to start a solution; drag to move it." : mode === "system" ? "Solid: forwards in time. Dashed: where it came from." : "Each curve runs both ways from its dot until it leaves the window.")}
          </p>

          <div className="field">
            <span className="field-label">Examples</span>
            <div className="chips">
              {mode === "one"
                ? ONE_EXAMPLES.map((ex) => (
                    <button
                      type="button"
                      key={ex.label}
                      className={cx(ex.slope === slope && "on")}
                      onClick={() => {
                        update({ slope: ex.slope, oneWindow: ex.window });
                        setSeeds([]);
                      }}
                    >
                      {ex.label}
                    </button>
                  ))
                : SYSTEM_EXAMPLES.map((ex) => (
                    <button
                      type="button"
                      key={ex.label}
                      className={cx(ex.fx === fx && ex.fy === fy && "on")}
                      onClick={() => {
                        update({ fx: ex.fx, fy: ex.fy, systemWindow: ex.window });
                        setSeeds([]);
                      }}
                    >
                      {ex.label}
                    </button>
                  ))}
            </div>
          </div>

          <div className="field">
            <span className="field-label">Window</span>
            <div className="window">
              {(["x from", "to", "y from", "to"] as const).map((name, i) => (
                <label key={i} style={{ display: "contents" }}>
                  <span>{name}</span>
                  <input type="number" step="any" className={cx(!typed && "bad")} value={windowText[i]} onChange={(e) => setBound(i, e.target.value)} aria-label={["x minimum", "x maximum", "y minimum", "y maximum"][i]} />
                </label>
              ))}
            </div>
          </div>

          <div className="controls">
            <button type="button" disabled={seeds.length === 0} onClick={() => setSeeds([])}>
              Clear curves
            </button>
            <Check checked={marks} onChange={setMarks}>
              {mode === "one" ? "Mark zero slope" : "Show nullclines"}
            </Check>
          </div>

          <p className="sandbox-help">
            Formulas use <code>x</code> and <code>y</code>, the operators <code>+ - * / ^</code>, and{" "}
            <code>sin cos tan exp ln sqrt abs atan</code>, with <code>pi</code> and <code>e</code>. Multiplication
            can be left out: <code>2x</code>, <code>xy</code>, <code>3sin(x)</code>.
          </p>
        </div>
      </div>
    </>
  );
}
