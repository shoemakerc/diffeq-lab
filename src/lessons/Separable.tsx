import { useState } from "react";
import { Fn, HLine, Handle, Plot, VLine } from "../components/Plot";
import { dm, m, Tex } from "../components/tex";
import { Figure, type Question, Recap, Slider, Steps } from "../components/ui";
import { fmt, tx } from "../lib/num";

const r = String.raw;

function LogisticFigure() {
  const [rate, setRate] = useState(0.8);
  const [K, setK] = useState(8);
  const [P0, setP0] = useState(0.5);
  const B = (K - P0) / P0;
  const P = (t: number) => K / (1 + B * Math.exp(-rate * t));
  const half = P0 < K / 2 ? Math.log(B) / rate : null;
  return (
    <Figure
      title="Logistic growth: drag the starting population"
      caption="The dashed grey curve is pure exponential growth from the same start. The two agree while the population is small, and part company as the ceiling comes into view."
    >
      <div className="beside">
        <Plot x={[0, 12]} y={[0, 12]} ratio={0.7} xLabel="t" yLabel="P" label={`Logistic growth from ${fmt(P0)} toward ${fmt(K)}`}>
          <HLine y={K} tone="4" dashed label="carrying capacity K" />
          <HLine y={K / 2} tone="soft" weight="thin" label="K/2" />
          <Fn f={(t) => P0 * Math.exp(rate * t)} tone="soft" dashed />
          <Fn f={P} tone="1" weight="bold" />
          {half !== null && <VLine x={half} tone="soft" weight="thin" />}
          <Handle at={[0, P0]} onDrag={([, y]) => setP0(Math.max(0.1, y))} lock="x" snap={0.1} name="Starting population" />
        </Plot>
        <div className="side">
          <Slider label={m`r`} name="Growth rate r" value={rate} min={0.2} max={2} step={0.05} onChange={setRate} />
          <Slider label={m`K`} name="Carrying capacity K" value={K} min={2} max={11} step={0.5} onChange={setK} />
          <p className="readout" aria-live="polite">
            <Tex src={r`P(t) = \dfrac{${tx(K)}}{1 ${B < 0 ? "-" : "+"} ${tx(Math.abs(B), 2)}\,e^{-${tx(rate)}t}}`} />
          </p>
          <p className="note">
            {P0 > K
              ? "Start above the ceiling and the population falls back to it."
              : half !== null
                ? `Growth is fastest as the curve crosses K/2, here at t = ${fmt(half)}. After that the curve bends over.`
                : "Already past K/2, so growth is slowing from the start."}
          </p>
        </div>
      </div>
    </Figure>
  );
}

function BlowUpFigure() {
  const [y0, setY0] = useState(1);
  const wall = 1 / y0;
  return (
    <Figure
      title="A solution that runs out of time"
      caption="Nothing about the right-hand side, y squared, looks dangerous. The solution reaches infinity anyway, and the place where it does depends on where it started."
    >
      <div className="beside">
        <Plot x={[-1, 5]} y={[0, 10]} ratio={0.65} xLabel="x" yLabel="y" label={`The solution of y prime equals y squared from ${fmt(y0)}, which blows up at x = ${fmt(wall)}`}>
          <VLine x={wall} tone="4" dashed label={`x = ${fmt(wall)}`} />
          <Fn f={(x) => y0 / (1 - y0 * x)} to={wall - 1e-3} tone="1" weight="bold" n={500} />
          <Handle at={[0, y0]} onDrag={([, y]) => setY0(Math.min(4, Math.max(0.25, y)))} lock="x" snap={0.05} name="Starting value" />
        </Plot>
        <div className="side">
          <Slider label={m`y(0)`} name="Starting value" value={y0} min={0.25} max={4} step={0.05} onChange={setY0} />
          <p className="readout" aria-live="polite">
            <Tex src={r`y' = y^2,\quad y(0) = ${tx(y0)}`} />
            <br />
            <Tex src={r`y = \dfrac{${tx(y0)}}{1 - ${y0 === 1 ? "" : tx(y0)}x}`} />
            <br />
            blows up at x = <strong>{fmt(wall)}</strong>
          </p>
          <p className="note">
            The formula has another branch to the right of the dashed line, but it is a different solution. The one
            that starts at your point exists only to the left.
          </p>
        </div>
      </div>
    </Figure>
  );
}

export function Separable() {
  return (
    <>
      <Recap>
        <p>
          If the right-hand side factors as a function of {m`x`} times a function of {m`y`}, move all the{" "}
          {m`y`}&rsquo;s to one side and integrate:
        </p>
        {dm`\frac{dy}{dx} = g(x)\,h(y) \quad\Longrightarrow\quad \int \frac{dy}{h(y)} = \int g(x)\,dx + C.`}
        <p>
          Then solve for {m`y`} if you can, and check separately for constant solutions where {m`h(y) = 0`}, which
          the division throws away.
        </p>
      </Recap>

      <p>
        This is the method from BC Calculus, and it is still the first thing to try. Splitting {m`dy/dx`} as if it
        were a fraction looks like sleight of hand, but it is only the chain rule read backwards. Write the equation
        as {m`\tfrac{1}{h(y)}\,y' = g(x)`} and integrate both sides with respect to {m`x`}; on the left, the
        substitution {m`u = y(x)`} turns {m`\int \tfrac{1}{h(y(x))}\,y'(x)\,dx`} into {m`\int \tfrac{du}{h(u)}`}.
      </p>

      <Steps
        title={<>Worked example: <span className="keep-case"><Tex src={r`\dfrac{dy}{dx} = 2xy,\quad y(0) = 3`} /></span></>}
        steps={[
          { head: "Separate.", body: <>{dm`\frac{dy}{y} = 2x\,dx`}<p>This needs {m`y \neq 0`}. Make a note of that.</p></> },
          { head: "Integrate both sides.", body: <>{dm`\ln|y| = x^2 + C`}<p>One constant is enough; a second on the left could be moved across and absorbed.</p></> },
          { head: "Solve for y.", body: <>{dm`|y| = e^{C}e^{x^2} \quad\Longrightarrow\quad y = Ae^{x^2}`}<p>Here {m`A = \pm e^{C}`} can be any nonzero number.</p></> },
          { head: "Pick up what the division dropped.", body: <p>{m`y = 0`} is a solution too (both sides of the original equation are zero). It corresponds to {m`A = 0`}, so the full family is {m`y = Ae^{x^2}`} with no restriction on {m`A`}.</p> },
          { head: "Use the initial condition.", body: <>{dm`y(0) = A = 3 \quad\Longrightarrow\quad y = 3e^{x^2}`}</> },
        ]}
      />

      <h2>The logistic equation</h2>
      <p>
        Exponential growth, {m`P' = rP`}, can&rsquo;t last. The standard repair is to let the growth rate fall off
        as the population nears a ceiling {m`K`}:
      </p>
      {dm`\frac{dP}{dt} = rP\left(1 - \frac{P}{K}\right).`}
      <p>
        It separates, and the integral on the left yields to partial fractions:{" "}
        {m`\tfrac{1}{P(1 - P/K)} = \tfrac{1}{P} + \tfrac{1}{K - P}`}. Integrating gives{" "}
        {m`\ln\left|\tfrac{P}{K - P}\right| = rt + C`}, and solving for {m`P`},
      </p>
      {dm`P(t) = \frac{K}{1 + Be^{-rt}}, \qquad B = \frac{K - P_0}{P_0}.`}

      <LogisticFigure />

      <p>
        The right-hand side {m`rP(1 - P/K)`} is a downward parabola in {m`P`} with its peak at {m`P = K/2`}, which is
        why the curve is steepest there. The two constant solutions, {m`P = 0`} and {m`P = K`}, are the ones the
        division would have lost.
      </p>

      <h2>Solutions with a finite lifetime</h2>
      <p>
        Separate {m`y' = y^2`} and you get {m`-1/y = x + C`}, so {m`y = \tfrac{y_0}{1 - y_0x}`}. For positive{" "}
        {m`y_0`} the denominator reaches zero at {m`x = 1/y_0`}.
      </p>

      <BlowUpFigure />

      <p>
        This is what the &ldquo;on some interval&rdquo; in the existence theorem was hedging against. Growth
        proportional to {m`y`} takes forever to reach infinity; growth proportional to {m`y^2`} gets there in finite
        time. Linear equations, as it happens, never do this: their solutions last as long as their coefficients
        behave.
      </p>

      <h2>When you can&rsquo;t solve for y</h2>
      <p>
        Often the integration works but the algebra afterwards doesn&rsquo;t, and you are left with a relation such
        as {m`y^5 + y = x^3 + C`}. That is a perfectly good answer, called an <strong>implicit solution</strong>:
        each solution is a level curve of {m`F(x, y) = y^5 + y - x^3`}. Chapter 6 takes that idea and runs with it.
      </p>
    </>
  );
}

export const separableQuiz: Question[] = [
  {
    ask: "Which of these equations is separable?",
    options: [m`y' = x + y`, m`y' = xy + x`, m`y' = \sin(xy)`, m`y' = x^2 + y^2`],
    answer: 1,
    why: (
      <>
        {m`xy + x = x(y + 1)`}, a function of {m`x`} times a function of {m`y`}. The others can&rsquo;t be factored
        that way. ({m`y' = x + y`} is linear, though, and chapter 5 handles it.)
      </>
    ),
  },
  {
    ask: <>Solve {m`y' = -x/y`} with {m`y(0) = 2`}.</>,
    options: [m`y = 2e^{-x^2/2}`, m`x^2 + y^2 = 4`, m`y = 2 - x^2/2`, m`x^2 - y^2 = -4`],
    answer: 1,
    why: (
      <>
        Separating gives {m`y\,dy = -x\,dx`}, so {m`\tfrac12y^2 = -\tfrac12x^2 + C`}, a circle. The initial point
        makes the radius 2. Solved for {m`y`}, it is the upper semicircle {m`y = \sqrt{4 - x^2}`}.
      </>
    ),
  },
  {
    ask: <>A population follows the logistic equation with {m`K = 100`} and {m`r = 0.5`}. At what size is it growing fastest?</>,
    options: ["25", "50", "75", "100"],
    answer: 1,
    why: (
      <>
        {m`rP(1 - P/K)`} is largest at {m`P = K/2`}, whatever {m`r`} is. At {m`P = 100`} growth has stopped
        altogether.
      </>
    ),
  },
];
