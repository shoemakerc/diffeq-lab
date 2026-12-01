import { useState } from "react";
import { Area, Curve, Dot, Fn, Plot, Seg, VLine } from "../components/Plot";
import { dm, m, Tex } from "../components/tex";
import { Chips, Figure, type Question, Recap, Segmented, Slider, Steps } from "../components/ui";
import { type V2, fmt, linspace, tx } from "../lib/num";

const r = String.raw;

interface Pair {
  id: string;
  tex: string;
  texF: string;
  f: (t: number) => number;
  F: (s: number) => number;
  /** The transform only exists for s greater than this. */
  from: number;
}

const PAIRS: Pair[] = [
  { id: "one", tex: "1", texF: r`\dfrac{1}{s}`, f: () => 1, F: (s) => 1 / s, from: 0 },
  { id: "t", tex: "t", texF: r`\dfrac{1}{s^2}`, f: (t) => t, F: (s) => 1 / (s * s), from: 0 },
  { id: "decay", tex: r`e^{-t}`, texF: r`\dfrac{1}{s + 1}`, f: (t) => Math.exp(-t), F: (s) => 1 / (s + 1), from: 0 },
  { id: "grow", tex: r`e^{t/2}`, texF: r`\dfrac{1}{s - \frac12}`, f: (t) => Math.exp(t / 2), F: (s) => 1 / (s - 0.5), from: 0.5 },
  { id: "sin", tex: r`\sin 2t`, texF: r`\dfrac{2}{s^2 + 4}`, f: (t) => Math.sin(2 * t), F: (s) => 2 / (s * s + 4), from: 0 },
  { id: "cos", tex: r`\cos 2t`, texF: r`\dfrac{s}{s^2 + 4}`, f: (t) => Math.cos(2 * t), F: (s) => s / (s * s + 4), from: 0 },
  { id: "step", tex: r`u(t - 2)`, texF: r`\dfrac{e^{-2s}}{s}`, f: (t) => (t >= 2 ? 1 : 0), F: (s) => Math.exp(-2 * s) / s, from: 0 },
];

function AreaFigure() {
  const [id, setId] = useState("one");
  const [s, setS] = useState(1);
  const p = PAIRS.find((x) => x.id === id)!;
  const converges = s > p.from + 1e-9;
  const product = linspace(0, 8, 400).map((t): V2 => [t, p.f(t) * Math.exp(-s * t)]);
  return (
    <Figure
      title="The transform as an area: slide s"
      caption="Left: the function (dashed), and the function multiplied by the damping factor (red). The shaded area, taken all the way out to infinity, is one number. Right: that number plotted for every s is the transform."
    >
      <Chips label="Function" value={id} onChange={setId} options={PAIRS.map((x) => ({ value: x.id, label: <Tex src={`f(t) = ${x.tex}`} /> }))} />
      <div className="controls">
        <Slider label={m`s`} name="s" value={s} min={0.1} max={4} step={0.05} onChange={setS} />
      </div>
      <div className="duo">
        <div>
          <p className="plot-cap">
            <Tex src={r`f(t)\,e^{-st}`} /> against t
          </p>
          <Plot x={[0, 8]} y={[-1.2, 2.2]} ratio={0.72} xLabel="t" label={`The function ${p.id} times e to the minus ${fmt(s)} t`}>
            <Fn f={p.f} tone="soft" dashed n={400} />
            <Fn f={(t) => Math.exp(-s * t)} tone="2" weight="thin" />
            <Area pts={product} tone="1" />
            <Curve pts={product} tone="1" weight="bold" />
          </Plot>
        </div>
        <div>
          <p className="plot-cap">F(s) against s</p>
          <Plot x={[0, 4]} y={[-0.5, 3]} ratio={0.72} xLabel="s" yLabel="F" label={`The transform of ${p.id}, with the current value of s marked`}>
            {p.from > 0 && <VLine x={p.from} tone="4" dashed />}
            <Fn f={p.F} from={p.from + 0.01} tone="2" weight="bold" n={400} />
            <VLine x={s} tone="1" weight="thin" />
            {converges && <Dot at={[s, Math.min(p.F(s), 3.2)]} tone="1" r={5.5} />}
          </Plot>
        </div>
      </div>
      <p className="readout" aria-live="polite">
        <Tex src={r`\mathcal{L}\{${p.tex}\} = ${p.texF}`} />
        {"   "}
        {converges ? (
          <>
            at s = {fmt(s)}: area = <strong>{fmt(p.F(s), 3)}</strong>
          </>
        ) : (
          <strong>the integral diverges for s ≤ {fmt(p.from)}</strong>
        )}
      </p>
      {!converges && <p className="note">The damping isn&rsquo;t strong enough to beat the growth of {m`e^{t/2}`}, so the area is infinite. A transform comes with a domain: here, {m`s > \tfrac12`}.</p>}
    </Figure>
  );
}

/** "t - 2", or plain "t" when there is no delay. */
const delayed = (a: number) => (a === 0 ? "t" : `t - ${tx(a)}`);
/** e^{-as} in TeX; `alone` is what to write when a = 0. */
const shift = (a: number, alone: string) => (a === 0 ? alone : `e^{-${a === 1 ? "" : tx(a)}s}`);

/** Response of y″ + 2y′ + 5y = 5u(t), from rest. */
const stepResponse = (t: number) => (t < 0 ? 0 : 1 - Math.exp(-t) * (Math.cos(2 * t) + 0.5 * Math.sin(2 * t)));
/** Response to an impulse of size 2 at t = 0. */
const kickResponse = (t: number) => (t < 0 ? 0 : Math.exp(-t) * Math.sin(2 * t));

function SwitchFigure() {
  const [mode, setMode] = useState<"pulse" | "kick">("pulse");
  const [a, setA] = useState(1);
  const [width, setWidth] = useState(3);
  const b = a + width;
  const y = mode === "pulse" ? (t: number) => stepResponse(t - a) - stepResponse(t - b) : (t: number) => kickResponse(t - a);
  return (
    <Figure
      title="An oscillator and a switch"
      caption="The grey line is the force; the red curve is the response of a damped spring that starts at rest. One formula covers the whole time axis, with the shift factors turning each piece on when its moment arrives."
    >
      <div className="controls">
        <Segmented
          label="Forcing"
          value={mode}
          onChange={setMode}
          options={[
            { value: "pulse", label: "Switched on, then off" },
            { value: "kick", label: "A hammer blow" },
          ]}
        />
        <Slider label={mode === "pulse" ? "on at t" : "struck at t"} value={a} min={0} max={6} step={0.05} onChange={setA} />
        {mode === "pulse" && <Slider label="stays on for" value={width} min={0.2} max={6} step={0.01} onChange={setWidth} />}
      </div>
      <Plot x={[0, 14]} y={[-0.75, 1.75]} ratio={0.4} xLabel="t" yLabel="y" label={mode === "pulse" ? `Response to a force switched on at ${fmt(a)} and off at ${fmt(b)}` : `Response to a blow at ${fmt(a)}`}>
        {mode === "pulse" ? (
          <Curve pts={[[0, 0], [a, 0], [a, 1], [b, 1], [b, 0], [14, 0]]} tone="soft" />
        ) : (
          <Seg a={[a, 0]} b={[a, 1.5]} tone="soft" arrow />
        )}
        <Fn f={y} tone="1" weight="bold" n={700} />
      </Plot>
      <p className="readout" aria-live="polite">
        {mode === "pulse" ? (
          <>
            <Tex src={r`y'' + 2y' + 5y = 5\,[\,u(${delayed(a)}) - u(${delayed(b)})\,]`} />
            <br />
            <Tex src={r`Y(s) = \dfrac{5\,(${shift(a, "1")} - ${shift(b, "1")})}{s\,(s^2 + 2s + 5)}`} />
            <br />
            <Tex src={r`y(t) = h(${delayed(a)}) - h(${delayed(b)}), \quad h(t) = u(t)\left[1 - e^{-t}\left(\cos 2t + \tfrac12\sin 2t\right)\right]`} />
          </>
        ) : (
          <>
            <Tex src={r`y'' + 2y' + 5y = 2\,\delta(${delayed(a)})`} />
            <br />
            <Tex src={r`Y(s) = \dfrac{2${shift(a, "")}}{s^2 + 2s + 5}`} />
            <br />
            <Tex src={r`y(t) = u(${delayed(a)})\,e^{-(${delayed(a)})}\sin 2(${delayed(a)})`} />
          </>
        )}
      </p>
    </Figure>
  );
}

export function Laplace() {
  return (
    <>
      <Recap>
        <p>The Laplace transform turns a function of {m`t`} into a function of {m`s`}:</p>
        {dm`F(s) = \mathcal{L}\{f\} = \int_0^\infty e^{-st}f(t)\,dt.`}
        <p>
          Its point is one rule, {m`\mathcal{L}\{f'\} = sF(s) - f(0)`}: differentiation becomes multiplication by{" "}
          {m`s`}. A linear differential equation with constant coefficients becomes an algebraic equation, with the
          initial conditions already built in. Solve it, then look up the inverse.
        </p>
      </Recap>

      <p>
        The definition is an improper integral of the kind you met in BC Calculus. For each fixed {m`s`}, multiply{" "}
        {m`f(t)`} by the decaying exponential {m`e^{-st}`} and find the total area. A large {m`s`} damps hard and only
        the early part of {m`f`} counts; a small {m`s`} lets more of it in. The transform records how that area
        depends on {m`s`}.
      </p>

      <AreaFigure />

      <h2>The rule that makes it useful</h2>
      <p>Transform a derivative and integrate by parts:</p>
      {dm`\begin{aligned} \mathcal{L}\{f'\} = \int_0^\infty e^{-st}f'(t)\,dt &= \Big[e^{-st}f(t)\Big]_0^\infty + s\int_0^\infty e^{-st}f(t)\,dt \\[4pt] &= sF(s) - f(0). \end{aligned}`}
      <p>
        Apply it twice and {m`\mathcal{L}\{f''\} = s^2F(s) - sf(0) - f'(0)`}. The transform is also linear, so it
        passes through sums and constant multiples. That is everything needed to transform an entire equation. The
        rest is a table, read left to right to transform and right to left to invert.
      </p>
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>f(t)</th>
              <th>F(s)</th>
              <th>f(t)</th>
              <th>F(s)</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>{m`1`}</td>
              <td>{m`\dfrac{1}{s}`}</td>
              <td>{m`\cos\omega t`}</td>
              <td>{m`\dfrac{s}{s^2 + \omega^2}`}</td>
            </tr>
            <tr>
              <td>{m`t^n`}</td>
              <td>{m`\dfrac{n!}{s^{n+1}}`}</td>
              <td>{m`\sin\omega t`}</td>
              <td>{m`\dfrac{\omega}{s^2 + \omega^2}`}</td>
            </tr>
            <tr>
              <td>{m`e^{at}`}</td>
              <td>{m`\dfrac{1}{s - a}`}</td>
              <td>{m`e^{at}f(t)`}</td>
              <td>{m`F(s - a)`}</td>
            </tr>
            <tr>
              <td>{m`\delta(t - a)`}</td>
              <td>{m`e^{-as}`}</td>
              <td>{m`u(t - a)\,f(t - a)`}</td>
              <td>{m`e^{-as}F(s)`}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <Steps
        title={<>Worked example: <span className="keep-case"><Tex src={r`y'' + 3y' + 2y = 2,\quad y(0) = 0,\ y'(0) = 0`} /></span></>}
        steps={[
          { head: "Transform both sides.", body: <>{dm`s^2Y + 3sY + 2Y = \frac{2}{s}`}<p>With zero initial conditions the derivative rule contributes nothing extra.</p></> },
          { head: "Solve for Y. This is the algebra step.", body: <>{dm`Y = \frac{2}{s\,(s^2 + 3s + 2)} = \frac{2}{s\,(s + 1)(s + 2)}`}</> },
          { head: "Split into partial fractions.", body: <>{dm`Y = \frac{1}{s} - \frac{2}{s + 1} + \frac{1}{s + 2}`}<p>Cover-up method: for the coefficient over {m`s + 1`}, delete that factor and put {m`s = -1`} in what remains: {m`\tfrac{2}{(-1)(1)} = -2`}.</p></> },
          { head: "Invert term by term from the table.", body: <>{dm`y = 1 - 2e^{-t} + e^{-2t}`}</> },
        ]}
      />

      <p>
        Look at the denominator in the second step. The factor {m`s^2 + 3s + 2`} is the characteristic polynomial of
        chapter 8, and its roots, {m`-1`} and {m`-2`}, become the exponents in the answer. The points where {m`Y(s)`}{" "}
        blows up are called its <strong>poles</strong>, and they are the roots you dragged around the complex plane
        earlier. Engineers read stability straight from the poles of a transform without ever inverting it.
      </p>

      <h2>Where it earns its keep</h2>
      <p>
        For smooth forcing, undetermined coefficients is quicker. The transform comes into its own when the forcing
        is switched: a force that turns on at {m`t = a`}, or a sudden blow. Two idealized functions describe these.
        The <strong>unit step</strong> {m`u(t - a)`} is 0 before {m`a`} and 1 after. The{" "}
        <strong>delta function</strong> {m`\delta(t - a)`} is an impulse: a force so brief and so strong that all it
        does is change the velocity by a jump. By the last line of the table, a delay of {m`a`} in time is just a
        factor of {m`e^{-as}`} in the transform.
      </p>

      <SwitchFigure />

      <p>
        In the first mode, switching the force off launches a second ringing, upside down, on top of whatever is
        left of the first. Whether the two reinforce or fight depends on the timing. Compare a pulse that lasts
        about 1.57 (half a period of the oscillation) with one that lasts 3.14 (a full period).
      </p>

      <h2>From here</h2>
      <p>
        That is the core of a first course. The natural next steps are power-series solutions for equations whose
        coefficients vary; Fourier series, which do for periodic forcing what this chapter did for switches; and
        partial differential equations such as the heat and wave equations, where the multivariable calculus you
        already have becomes the main character. In the meantime the <a href="#/sandbox">sandbox</a> will draw the
        slope field or phase portrait of anything you type.
      </p>
    </>
  );
}

export const laplaceQuiz: Question[] = [
  {
    ask: <>What is {m`\mathcal{L}\{e^{3t}\}`}?</>,
    options: [m`\dfrac{1}{s + 3}`, m`\dfrac{1}{s - 3}`, m`\dfrac{3}{s}`, m`\dfrac{3}{s^2 + 9}`],
    answer: 1,
    why: (
      <>
        {m`\int_0^\infty e^{-st}e^{3t}\,dt = \int_0^\infty e^{-(s - 3)t}\,dt = \tfrac{1}{s - 3}`}, valid for{" "}
        {m`s > 3`}.
      </>
    ),
  },
  {
    ask: <>If {m`y(0) = 4`}, what is the transform of {m`y'`} in terms of {m`Y(s)`}?</>,
    options: [m`sY - 4`, m`sY + 4`, m`Y/s - 4`, m`4sY`],
    answer: 0,
    why: <>{m`\mathcal{L}\{y'\} = sY(s) - y(0)`}. This is how the initial condition gets into the algebra.</>,
  },
  {
    ask: <>{m`Y(s) = \dfrac{1}{(s + 1)(s + 2)}`}. What is {m`y(t)`}?</>,
    options: [m`e^{-t} - e^{-2t}`, m`e^{-t}\,e^{-2t}`, m`e^{t} - e^{2t}`, m`e^{-3t}`],
    answer: 0,
    why: (
      <>
        Partial fractions: {m`\tfrac{1}{(s + 1)(s + 2)} = \tfrac{1}{s + 1} - \tfrac{1}{s + 2}`}. A product of
        transforms is <em>not</em> the transform of a product, which is why the fractions have to be split first.
      </>
    ),
  },
];
