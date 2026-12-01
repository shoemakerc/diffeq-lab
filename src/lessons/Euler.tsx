import { useState } from "react";
import { Curve, Dot, Fn, Label, Plot, SlopeField } from "../components/Plot";
import { dm, m, Tex } from "../components/tex";
import { Chips, Figure, type Question, Recap, Segmented, Slider } from "../components/ui";
import { type V2, fmt } from "../lib/num";
import { type Method, march } from "../lib/ode";

const r = String.raw;

interface Problem {
  id: string;
  tex: string;
  f: (x: number, y: number) => number;
  exact: (x: number) => number;
  y0: number;
  end: number;
  y: V2;
}

const PROBLEMS: Problem[] = [
  { id: "exp", tex: r`y' = y,\ y(0) = 1`, f: (_, y) => y, exact: Math.exp, y0: 1, end: 2, y: [0, 8] },
  { id: "lin", tex: r`y' = x - y,\ y(0) = 1`, f: (x, y) => x - y, exact: (x) => x - 1 + 2 * Math.exp(-x), y0: 1, end: 3, y: [0, 2.5] },
  { id: "bell", tex: r`y' = -2xy,\ y(0) = 1`, f: (x, y) => -2 * x * y, exact: (x) => Math.exp(-x * x), y0: 1, end: 2.5, y: [-0.25, 1.25] },
  { id: "logistic", tex: r`y' = 2y(1 - y),\ y(0) = 0.1`, f: (_, y) => 2 * y * (1 - y), exact: (x) => 1 / (1 + 9 * Math.exp(-2 * x)), y0: 0.1, end: 4, y: [0, 1.25] },
  { id: "stiff", tex: r`y' = -8y,\ y(0) = 1`, f: (_, y) => -8 * y, exact: (x) => Math.exp(-8 * x), y0: 1, end: 3, y: [-1.5, 1.5] },
];

const METHODS: { value: Method; label: string }[] = [
  { value: "euler", label: "Euler" },
  { value: "heun", label: "Improved Euler" },
  { value: "rk4", label: "Runge–Kutta 4" },
];

const sci = (x: number) => (x === 0 ? "0" : Math.abs(x) >= 0.001 && Math.abs(x) < 1000 ? fmt(x, 4) : x.toExponential(1).replace("-", "−"));

function StepFigure() {
  const [id, setId] = useState("exp");
  const [power, setPower] = useState(2);
  const [method, setMethod] = useState<Method>("euler");
  const p = PROBLEMS.find((x) => x.id === id)!;
  const n = 2 ** power;
  const h = p.end / n;
  const pts = march(p.f, 0, p.y0, h, n, method);
  const last = pts.at(-1)![1];
  const truth = p.exact(p.end);
  const rows = pts.slice(0, 7);

  return (
    <Figure
      title="Fewer, bigger steps or more, smaller ones"
      caption="The teal curve is the true solution. The red path is what the method produces: straight runs that only look at the slope where each one starts."
    >
      <Chips label="Problem" value={id} onChange={setId} options={PROBLEMS.map((x) => ({ value: x.id, label: <Tex src={x.tex} /> }))} />
      <div className="controls">
        <Segmented label="Method" value={method} onChange={setMethod} options={METHODS} />
        <Slider label="steps" value={power} min={0} max={7} step={1} onChange={setPower} show={n} />
      </div>
      <div className="beside">
        <Plot x={[0, p.end]} y={p.y} ratio={0.68} xLabel="x" yLabel="y" label={`${n} steps of ${method} against the exact solution`}>
          <SlopeField f={p.f} nx={20} />
          <Fn f={p.exact} tone="2" weight="bold" />
          <Curve pts={pts} tone="1" />
          {n <= 32 && pts.map((q, i) => <Dot key={i} at={q} tone="1" r={n > 16 ? 2.5 : 3.5} />)}
        </Plot>
        <div className="side">
          <p className="readout" aria-live="polite">
            step size h = <strong>{fmt(h, 4)}</strong>
            <br />
            estimate of y({p.end}) = {sci(last)}
            <br />
            true value = {sci(truth)}
            <br />
            error = <strong>{sci(Math.abs(last - truth))}</strong>
          </p>
          <div className="table-wrap">
            <table className="table numbers">
              <thead>
                <tr>
                  <th>n</th>
                  <th>
                    x<sub>n</sub>
                  </th>
                  <th>
                    y<sub>n</sub>
                  </th>
                  <th>slope</th>
                  <th>true y</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(([x, y], i) => (
                  <tr key={i}>
                    <td>{i}</td>
                    <td>{fmt(x, 3)}</td>
                    <td>{sci(y)}</td>
                    <td>{sci(p.f(x, y))}</td>
                    <td>{sci(p.exact(x))}</td>
                  </tr>
                ))}
                {pts.length > rows.length && (
                  <tr>
                    <td colSpan={5}>… {pts.length - rows.length} more</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </Figure>
  );
}

const POWERS = [0, 1, 2, 3, 4, 5, 6, 7, 8];
const ORDER = { euler: 1, heun: 2, rk4: 4 } as const;
const TONE = { euler: "1", heun: "3", rk4: "2" } as const;

function OrderFigure() {
  const [id, setId] = useState("lin");
  const p = PROBLEMS.find((x) => x.id === id)!;
  const truth = p.exact(p.end);
  const lines = METHODS.map(({ value, label }) => {
    const pts = POWERS.map((k): V2 => {
      const n = 2 ** k;
      const err = Math.abs(march(p.f, 0, p.y0, p.end / n, n, value).at(-1)![1] - truth);
      return [Math.log10(p.end / n), Math.log10(Math.max(err, 1e-16))];
    });
    const a = pts[pts.length - 3];
    const b = pts[pts.length - 2];
    return { value, label, pts, ratio: 10 ** (a[1] - b[1]) };
  });
  const pow = (v: number) => `10${[...String(v)].map((c) => "⁻⁰¹²³⁴⁵⁶⁷⁸⁹"["-0123456789".indexOf(c)]).join("")}`;

  return (
    <Figure
      title="How fast the error shrinks"
      caption="Both axes are logarithmic, so a method whose error is proportional to a power of h shows up as a straight line, and the power is its slope."
    >
      <Chips label="Problem" value={id} onChange={setId} options={PROBLEMS.filter((x) => x.id !== "stiff").map((x) => ({ value: x.id, label: <Tex src={x.tex} /> }))} />
      <div className="beside">
        <Plot x={[-2.3, 0.7]} y={[-13, 1]} ratio={0.75} xLabel="step size h" yLabel="error at the end" fmtX={pow} fmtY={pow} xTicks={[-2, -1, 0]} yTicks={[-12, -9, -6, -3, 0]} noAxes label="Error against step size for three methods, on logarithmic axes">
          {lines.map((l) => (
            <g key={l.value}>
              <Curve pts={l.pts} tone={TONE[l.value]} />
              {l.pts.map((q, i) => (
                <Dot key={i} at={q} tone={TONE[l.value]} r={3} />
              ))}
              <Label at={l.pts[7]} tone={TONE[l.value]} dx={-4} dy={-9}>{`slope ${ORDER[l.value]}`}</Label>
            </g>
          ))}
        </Plot>
        <div className="side">
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Method</th>
                  <th>Halve h, and the error divides by</th>
                </tr>
              </thead>
              <tbody>
                {lines.map((l) => (
                  <tr key={l.value}>
                    <td className={`ink-${TONE[l.value]}`}>{l.label}</td>
                    <td>
                      about {fmt(l.ratio, 1)} <span className="controls-note">(theory: {2 ** ORDER[l.value]})</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="note">
            Sixteen times less error for twice the work is why Runge&ndash;Kutta is the default nearly everywhere,
            including in every other figure in this app.
          </p>
        </div>
      </div>
    </Figure>
  );
}

export function Euler() {
  return (
    <>
      <Recap>
        <p>
          Most differential equations have no formula for their solution, so they are solved by stepping: from where
          you are, follow the slope for a short distance {m`h`}, then look again.
        </p>
        {dm`x_{n+1} = x_n + h, \qquad y_{n+1} = y_n + h\,f(x_n, y_n)`}
        <p>Euler&rsquo;s method has error proportional to {m`h`}. Its descendants do far better for the same idea.</p>
      </Recap>

      <p>
        Euler&rsquo;s method is the tangent-line approximation used over and over. At {m`(x_n, y_n)`} the equation
        tells you the slope; pretend the slope stays put over the next {m`h`}, and walk. It is the slope field
        followed on foot.
      </p>

      <StepFigure />

      <p>
        Start with {m`y' = y`} and a few steps. The estimate comes in low, and it always will here: the true curve
        is concave up, so every tangent line runs underneath it, and the method never looks ahead to see the slope
        increasing. Then try {m`y' = -8y`} with 4 or 8 steps. The true solution dies away quietly while Euler&rsquo;s
        swings from side to side and grows. Each step multiplies {m`y`} by {m`1 - 8h`}, and once {m`h`} is bigger
        than {m`\tfrac14`} that factor is beyond {m`-1`}. An equation like this, where the method forces a small
        step that the solution itself doesn&rsquo;t seem to need, is called <strong>stiff</strong>.
      </p>

      <h2>Why the error is proportional to h</h2>
      <p>
        Taylor&rsquo;s theorem says {m`y(x + h) = y(x) + h\,y'(x) + \tfrac12 h^2 y''(x) + \cdots`}. Euler keeps the
        first two terms, so each step is off by about {m`\tfrac12 h^2 y''`}. Getting across an interval of length{" "}
        {m`L`} takes {m`L/h`} steps, and {m`L/h`} errors of size {m`h^2`} add up to something of size {m`h`}. Halve
        the step and you halve the error, at double the work. That is a poor exchange rate.
      </p>

      <h2>Looking before you leap</h2>
      <p>
        The fix is to sample the slope at more than one place. <strong>Improved Euler</strong> (also called
        Heun&rsquo;s method) takes a trial Euler step, measures the slope where it lands, and then redoes the step
        using the average of the two:
      </p>
      {dm`k_1 = f(x_n, y_n), \quad k_2 = f(x_n + h,\ y_n + hk_1), \quad y_{n+1} = y_n + \tfrac{h}{2}(k_1 + k_2).`}
      <p>
        It is the trapezoid rule to Euler&rsquo;s left-endpoint rule, and its error is proportional to {m`h^2`}. The
        classical <strong>fourth-order Runge&ndash;Kutta</strong> method uses four samples per step, weighted like
        Simpson&rsquo;s rule, and its error goes as {m`h^4`}.
      </p>

      <OrderFigure />
    </>
  );
}

export const eulerQuiz: Question[] = [
  {
    ask: <>Use Euler&rsquo;s method with {m`h = 0.1`} on {m`y' = x + y`}, {m`y(0) = 1`}. What is the estimate of {m`y(0.2)`}?</>,
    options: ["1.20", "1.21", "1.22", "1.24"],
    answer: 2,
    why: (
      <>
        First step: slope {m`0 + 1 = 1`}, so {m`y_1 = 1 + 0.1(1) = 1.1`}. Second step: slope{" "}
        {m`0.1 + 1.1 = 1.2`}, so {m`y_2 = 1.1 + 0.1(1.2) = 1.22`}.
      </>
    ),
  },
  {
    ask: <>Euler&rsquo;s method with {m`h = 0.1`} gives an error of 0.04. Roughly what error should you expect with {m`h = 0.025`}?</>,
    options: ["0.02", "0.01", "0.0025", "0.00016"],
    answer: 1,
    why: (
      <>
        Euler is first order: error is proportional to {m`h`}. A quarter of the step gives a quarter of the error.
        (0.0025 would be a second-order method, and 0.00016 a fourth-order one.)
      </>
    ),
  },
  {
    ask: "While the true solution is concave up, Euler's estimates fall",
    options: ["below the true curve", "above the true curve", "exactly on it", "alternately above and below"],
    answer: 0,
    why: <>A concave-up curve lies above its tangent lines, and each Euler step is a walk along a tangent line.</>,
  },
];
