import { useState } from "react";
import { Fn, HLine, Handle, Label, Plot, VLine } from "../components/Plot";
import { dm, m, Tex } from "../components/tex";
import { Figure, type Question, Recap, Segmented, Slider, Steps } from "../components/ui";
import { fmt } from "../lib/num";

const r = String.raw;
const MEAN = 20;
const SWING = 8;
const W = (2 * Math.PI) / 24;

function CoolingFigure() {
  const [mode, setMode] = useState<"steady" | "daily">("steady");
  const [k, setK] = useState(0.15);
  const [T0, setT0] = useState(36);
  const daily = mode === "daily";
  const outside = (t: number) => (daily ? MEAN + SWING * Math.sin(W * t) : MEAN);
  const gain = k / Math.hypot(k, W);
  const lag = Math.atan(W / k) / W;
  const settled = (t: number) => (daily ? MEAN + ((SWING * k) / (k * k + W * W)) * (k * Math.sin(W * t) - W * Math.cos(W * t)) : MEAN);
  const T = (t: number) => settled(t) + (T0 - settled(0)) * Math.exp(-k * t);
  const end = daily ? 72 : 48;

  return (
    <Figure
      title="Newton's law of cooling: drag the starting temperature"
      caption="The red curve is the full solution. The teal one is the part that survives, and the gap between them is the transient, which shrinks by the same factor every hour no matter where it started."
    >
      <div className="controls">
        <Segmented
          label="Surroundings"
          value={mode}
          onChange={setMode}
          options={[
            { value: "steady", label: "A room at 20°" },
            { value: "daily", label: "Outdoors, day and night" },
          ]}
        />
        <Slider label={m`k`} name="Rate constant k" value={k} min={0.03} max={1} step={0.01} onChange={setK} />
      </div>
      <div className="beside">
        <Plot x={[0, end]} y={[0, 40]} ratio={0.62} xLabel="hours" yLabel="temperature" xTicks={daily ? [0, 12, 24, 36, 48, 60, 72] : [0, 12, 24, 36, 48]} label={`Temperature over time, starting at ${fmt(T0)} degrees with k = ${fmt(k)}`}>
          {daily ? <Fn f={outside} tone="soft" dashed /> : <HLine y={MEAN} tone="soft" dashed />}
          {!daily && <VLine x={1 / k} tone="4" weight="thin" />}
          {!daily && (
            <Label at={[1 / k, 3]} tone="4" dx={6}>
              t = 1/k
            </Label>
          )}
          <Fn f={settled} tone="2" n={300} />
          <Fn f={T} tone="1" weight="bold" n={300} />
          <Handle at={[0, T0]} onDrag={([, y]) => setT0(y)} lock="x" snap={0.5} name="Starting temperature" />
        </Plot>
        <div className="side">
          <ul className="legend">
            <li className="ink-1">
              <i /> T(t)
            </li>
            <li className="ink-2">
              <i /> steady state
            </li>
            <li>
              <i className="dashed" /> surroundings
            </li>
          </ul>
          <p className="readout" aria-live="polite">
            {daily ? (
              <>
                outside swings ±{SWING}°, inside swings <strong>±{fmt(SWING * gain, 1)}°</strong>
                <br />
                and peaks <strong>{fmt(lag, 1)} h</strong> later
              </>
            ) : (
              <>
                <Tex src={r`T = 20 ${T0 - MEAN < 0 ? "-" : "+"} ${fmt(Math.abs(T0 - MEAN), 1)}\,e^{-${fmt(k)}t}`} />
                <br />
                time constant 1/k = <strong>{fmt(1 / k, 1)} h</strong>
              </>
            )}
          </p>
          <p className="note">
            {daily
              ? k < 0.1
                ? "A small k is a well-insulated house: the swings are ironed out, and what is left of them arrives about a quarter of a day late."
                : k > 0.5
                  ? "A large k is a tent: the inside follows the outside almost at once."
                  : "The inside temperature is a smaller, later copy of the outside one. Try the extremes of k."
              : "After one time constant the gap to room temperature has shrunk to 37% of what it was (that is 1/e); after three, to 5%."}
          </p>
        </div>
      </div>
    </Figure>
  );
}

export function Linear() {
  return (
    <>
      <Recap>
        <p>
          A first-order linear equation can always be put in the form {m`y' + p(x)\,y = q(x)`}. Multiply through by
          the <strong>integrating factor</strong> {m`\mu = e^{\int p\,dx}`} and the left side becomes the derivative
          of a product:
        </p>
        {dm`(\mu y)' = \mu q \quad\Longrightarrow\quad y = \frac{1}{\mu}\left(\int \mu q\,dx + C\right).`}
        <p>
          The answer always has the shape <em>one particular solution</em> plus <em>C times a solution of the
          equation with q = 0</em>.
        </p>
      </Recap>

      <p>
        Take {m`y' + 2y = 4x`}. You can&rsquo;t separate it: {m`4x - 2y`} is not a product. But look at the left
        side. It has a {m`y'`} and a {m`y`}, and so does the product rule, {m`(\mu y)' = \mu y' + \mu' y`}. If we
        multiply the equation by some function {m`\mu`}, the left side is {m`\mu y' + \mu p\,y`}, and that{" "}
        <em>is</em> a product-rule derivative provided {m`\mu' = \mu p`}. That condition is a separable equation for{" "}
        {m`\mu`}, with solution {m`\mu = e^{\int p\,dx}`}.
      </p>

      <Steps
        title={<>Worked example: <span className="keep-case"><Tex src="y' + 2y = 4x" /></span></>}
        steps={[
          { head: "Put it in standard form and read off p and q.", body: <p>It already is: the coefficient of {m`y'`} is 1, with {m`p = 2`} and {m`q = 4x`}. If there were a coefficient on {m`y'`}, divide by it first.</p> },
          { head: "Find the integrating factor.", body: <>{dm`\mu = e^{\int 2\,dx} = e^{2x}`}<p>Any one antiderivative will do, so leave out the constant.</p></> },
          { head: "Multiply through. The left side collapses.", body: <>{dm`e^{2x}y' + 2e^{2x}y = 4xe^{2x} \quad\Longrightarrow\quad \left(e^{2x}y\right)' = 4xe^{2x}`}</> },
          { head: "Integrate (by parts, here).", body: <>{dm`e^{2x}y = \int 4xe^{2x}\,dx = (2x - 1)e^{2x} + C`}</> },
          { head: "Divide by the integrating factor.", body: <>{dm`y = 2x - 1 + Ce^{-2x}`}<p>Check: {m`y' + 2y = (2 - 2Ce^{-2x}) + (4x - 2 + 2Ce^{-2x}) = 4x`}.</p></> },
        ]}
      />

      <h2>The shape of every answer</h2>
      <p>
        Look at what came out: {m`y = (2x - 1) + Ce^{-2x}`}. The first piece is one particular solution of the
        equation. The second is the general solution of the <strong>homogeneous</strong> equation {m`y' + 2y = 0`},
        the one with the right-hand side replaced by zero. This is not special to the example. If {m`y_1`} and{" "}
        {m`y_2`} both solve {m`y' + py = q`}, subtract the two equations and their difference solves{" "}
        {m`y' + py = 0`}. So any two solutions differ by a homogeneous solution, and
      </p>
      {dm`y = y_p + C\,y_h.`}
      <p>
        When {m`p`} is positive, {m`y_h`} decays, and it is called the <strong>transient</strong>: it carries the
        memory of the initial condition and then fades. What remains is the <strong>steady state</strong>, which
        every solution shares. The same decomposition holds for linear equations of every order, and chapters 8 and
        9 are built on it.
      </p>

      <h2>Cooling, with weather</h2>
      <p>
        Newton&rsquo;s law of cooling says an object&rsquo;s temperature moves toward its surroundings at a rate
        proportional to the difference: {m`T' = -k\,(T - A(t))`}, or in standard form {m`T' + kT = kA(t)`}. When the
        surroundings are constant, the solution is an exponential approach. When they vary, the object tries to
        follow, and how well it manages depends on {m`k`}.
      </p>

      <CoolingFigure />

      <p>
        For the day-and-night case the forcing is {m`A(t) = 20 + 8\sin\omega t`} with {m`\omega = 2\pi/24`}. Working
        it through with the integrating factor {m`e^{kt}`} gives a steady state that is another sine wave at the
        same frequency, with amplitude multiplied by {m`k/\sqrt{k^2 + \omega^2}`} and delayed by the angle{" "}
        {m`\arctan(\omega/k)`}. Smaller and later: remember that pair. It returns in chapter 9 with a vengeance.
      </p>
      <p>
        The same equation runs a good many other things. A tank holding {m`V`} litres with brine flowing in and out
        at {m`r`} litres a minute has salt content {m`S`} obeying {m`S' = rc_{\text{in}} - (r/V)S`}: rate in minus
        rate out. A capacitor charging through a resistor is {m`RC\,V' + V = V_{\text{source}}`}. Each has a time
        constant, {m`V/r`} or {m`RC`}, playing the part of {m`1/k`}.
      </p>
    </>
  );
}

export const linearQuiz: Question[] = [
  {
    ask: <>What is the integrating factor for {m`y' + \tfrac{3}{x}\,y = x^2`} (with {m`x > 0`})?</>,
    options: [m`e^{3x}`, m`x^3`, m`3\ln x`, m`e^{x^3}`],
    answer: 1,
    why: (
      <>
        {m`\mu = e^{\int 3/x\,dx} = e^{3\ln x} = x^3`}. Multiplying through gives {m`(x^3y)' = x^5`}.
      </>
    ),
  },
  {
    ask: <>What happens to the solutions of {m`y' + y = 5`} as {m`x \to \infty`}?</>,
    options: ["They all approach 5", "They all approach 0", "They grow without bound", "It depends on the initial condition"],
    answer: 0,
    why: (
      <>
        The general solution is {m`y = 5 + Ce^{-x}`}: steady state 5, plus a transient that dies whatever {m`C`} is.
      </>
    ),
  },
  {
    ask: "Which of these is a linear equation?",
    options: [m`y' + y^2 = x`, m`y\,y' = x`, m`y' + x^2y = \sin x`, m`y' = \sin y`],
    answer: 2,
    why: (
      <>
        Linear means linear in {m`y`} and {m`y'`}. Powers and sines of {m`x`} are fine. In the others {m`y`} is
        squared, multiplied by its own derivative, or inside a sine.
      </>
    ),
  },
];
