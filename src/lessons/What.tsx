import { useState } from "react";
import { Fn, Handle, Plot } from "../components/Plot";
import { dm, m, Tex } from "../components/tex";
import { Chips, Figure, type Question, Recap, Slider } from "../components/ui";
import { type V2, fmt, tx } from "../lib/num";

const r = String.raw;

const FAMILY = [-4, -2, -1, -0.5, -0.25, 0, 0.25, 0.5, 1, 2, 4];

function FamilyFigure() {
  const [k, setK] = useState(0.5);
  const [p, setP] = useState<V2>([1, 1.5]);
  const C = p[1] * Math.exp(-k * p[0]);
  return (
    <Figure
      title="One equation, a whole family of solutions"
      caption="Every grey curve satisfies the equation. The initial condition, the point you drag, picks out one of them."
    >
      <div className="beside">
        <Plot x={[-3, 3]} y={[-4, 4]} ratio={0.75} xLabel="x" yLabel="y" label={`Solutions of y prime equals ${fmt(k)} y, with the one through (${fmt(p[0])}, ${fmt(p[1])}) picked out`}>
          {FAMILY.map((c) => (
            <Fn key={c} f={(x) => c * Math.exp(k * x)} tone="soft" weight="thin" />
          ))}
          <Fn f={(x) => C * Math.exp(k * x)} tone="1" weight="bold" />
          <Handle at={p} onDrag={setP} snap={0.25} name="The initial condition" />
        </Plot>
        <div className="side">
          <Slider label={m`k`} name="k" value={k} min={-1.5} max={1.5} step={0.05} onChange={setK} />
          <p className="readout" aria-live="polite">
            <Tex src={r`y' = ${tx(k)}\,y,\quad y(${tx(p[0])}) = ${tx(p[1])}`} />
            <br />
            <strong>
              <Tex src={r`y = ${tx(C, 3)}\,e^{${tx(k)}x}`} />
            </strong>
          </p>
          <p className="note">
            The general solution is {m`y = Ce^{kx}`}. Putting the point in gives {m`C = y_0e^{-kx_0} = ${tx(C, 3)}`}.
            {k === 0 ? " With k = 0 nothing changes at all, and every solution is a constant." : k < 0 ? " With k negative every solution decays toward zero." : " With k positive every solution runs away from zero."}
          </p>
        </div>
      </div>
    </Figure>
  );
}

const CANDIDATES = [
  { id: "sin", tex: r`\sin x`, y: Math.sin, ypp: (x: number) => -Math.sin(x), sum: "0", ok: true },
  { id: "cos", tex: r`\cos x`, y: Math.cos, ypp: (x: number) => -Math.cos(x), sum: "0", ok: true },
  { id: "exp", tex: r`e^{x}`, y: Math.exp, ypp: Math.exp, sum: r`2e^{x}`, ok: false },
  { id: "sq", tex: r`x^2`, y: (x: number) => x * x, ypp: () => 2, sum: r`x^2 + 2`, ok: false },
  { id: "mix", tex: r`2\sin x - \cos x`, y: (x: number) => 2 * Math.sin(x) - Math.cos(x), ypp: (x: number) => -2 * Math.sin(x) + Math.cos(x), sum: "0", ok: true },
  { id: "sin2", tex: r`\sin 2x`, y: (x: number) => Math.sin(2 * x), ypp: (x: number) => -4 * Math.sin(2 * x), sum: r`-3\sin 2x`, ok: false },
];

function CheckFigure() {
  const [id, setId] = useState("sin");
  const c = CANDIDATES.find((x) => x.id === id)!;
  return (
    <Figure
      title={<>Plug it in: which of these solve <span className="keep-case"><Tex src="y'' + y = 0" /></span>?</>}
      caption="The gold curve is the left-hand side of the equation with the candidate substituted. A solution makes it zero for every x, not just at a few crossings."
    >
      <Chips label="Candidate functions" value={id} onChange={setId} options={CANDIDATES.map((x) => ({ value: x.id, label: <Tex src={`y = ${x.tex}`} /> }))} />
      <div className="beside">
        <Plot x={[-6.5, 6.5]} y={[-4, 4]} ratio={0.6} xLabel="x" label={`The candidate ${c.id}, its second derivative, and their sum`}>
          <Fn f={c.y} tone="1" />
          <Fn f={c.ypp} tone="2" dashed />
          <Fn f={(x) => c.y(x) + c.ypp(x)} tone="3" weight="bold" />
        </Plot>
        <div className="side">
          <ul className="legend">
            <li className="ink-1">
              <i /> <Tex src="y" />
            </li>
            <li className="ink-2">
              <i className="dashed" /> <Tex src="y''" />
            </li>
            <li className="ink-3">
              <i /> <Tex src="y'' + y" />
            </li>
          </ul>
          <p className="readout" aria-live="polite">
            <Tex src={`y'' + y = ${c.sum}`} />
          </p>
          <p className="verdict">
            {c.ok ? (
              <>
                <strong className="ink-2">A solution.</strong> The sum is zero everywhere.
              </>
            ) : (
              <>
                <strong className="ink-1">Not a solution.</strong> {c.id === "sin2" ? "It hits zero now and then, but an equation that holds at a few points is not an identity." : "The left-hand side is not zero."}
              </>
            )}
          </p>
        </div>
      </div>
    </Figure>
  );
}

export function What() {
  return (
    <>
      <Recap>
        <p>
          A differential equation relates an unknown <em>function</em> to its own derivatives. Solving it means finding
          every function that fits. There is usually a whole family of them, one for each choice of constants, and an
          initial condition picks one out.
        </p>
      </Recap>

      <p>
        In algebra the unknown is a number: solve {m`x^2 = 4`} and you get {m`x = \pm 2`}. In a differential equation
        the unknown is a function, and what you are told about it is how it changes. The one everybody meets first is
      </p>
      {dm`\frac{dy}{dx} = ky,`}
      <p>
        which says the rate of change of {m`y`} is proportional to {m`y`} itself. Money earning interest, a
        decaying isotope, and the temperature gap between a cup of coffee and the room all obey it. You already know the answer, {m`y = Ce^{kx}`}, and
        you can check it in one line: the derivative of {m`Ce^{kx}`} is {m`kCe^{kx}`}, which is {m`k`} times what you
        started with.
      </p>
      <p>
        Notice that the check works for <em>every</em> value of {m`C`}. The equation alone doesn&rsquo;t know how
        much money you started with. An <strong>initial condition</strong> such as {m`y(0) = 3`} supplies that, and
        the equation together with its initial condition is an <strong>initial value problem</strong>.
      </p>

      <FamilyFigure />

      <h2>What counts as a solution</h2>
      <p>
        A solution is a function that turns the equation into an identity, true at every {m`x`} on some interval.
        That gives you something valuable: however a candidate was found, by method, by guesswork or by reading the
        back of the book, you can always test it by substituting. Try it on {m`y'' + y = 0`}.
      </p>

      <CheckFigure />

      <p>
        Two things to take from that. Both {m`\sin x`} and {m`\cos x`} work, and so does any combination of them.
        That is no accident; it happens for every <em>linear</em> equation and is the engine of chapters 8 and 9. And
        this time the family has <em>two</em> free constants, {m`y = C_1\cos x + C_2\sin x`}, because the equation
        involves a second derivative.
      </p>

      <h2>The vocabulary</h2>
      <p>Four words do most of the sorting, and which method applies depends on them.</p>
      <ul>
        <li>
          <strong>Order</strong>: the highest derivative that appears. An equation of order {m`n`} needs {m`n`}{" "}
          initial conditions (for a moving object, position and velocity).
        </li>
        <li>
          <strong>Linear</strong>: {m`y`} and its derivatives appear only to the first power, never multiplied
          together or tucked inside another function. The coefficients may depend on {m`x`} as wildly as they like.
        </li>
        <li>
          <strong>Autonomous</strong>: the independent variable doesn&rsquo;t appear on its own. The rule for change
          is the same at all times.
        </li>
        <li>
          <strong>Ordinary</strong>: one independent variable, so ordinary derivatives. Equations in the partial
          derivatives you met in multivariable calculus are PDEs, a separate subject. Everything here is an ODE.
        </li>
      </ul>
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Equation</th>
              <th>Order</th>
              <th>Linear?</th>
              <th>Where it turns up</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>{m`y' = ky`}</td>
              <td>1</td>
              <td>yes</td>
              <td>growth and decay</td>
            </tr>
            <tr>
              <td>{m`y' = y(1 - y)`}</td>
              <td>1</td>
              <td>no ({m`y^2`})</td>
              <td>a population with a ceiling</td>
            </tr>
            <tr>
              <td>{m`y'' + 0.5y' + 4y = \cos t`}</td>
              <td>2</td>
              <td>yes</td>
              <td>a driven spring</td>
            </tr>
            <tr>
              <td>{m`\theta'' + \sin\theta = 0`}</td>
              <td>2</td>
              <td>no ({m`\sin\theta`})</td>
              <td>a pendulum</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p>
        Linear matters most. Linear equations have a complete theory and, often, formulas. Nonlinear ones mostly
        don&rsquo;t, and for them the tools are pictures, approximation and numerical methods, which are no less
        respectable.
      </p>

      <h2>The route from here</h2>
      <p>
        If your last course was BC Calculus, chapters 2 to 4 (slope fields, Euler&rsquo;s method, separable equations)
        will be familiar and can be taken at speed. Chapters 5 to 7 finish off first-order equations, and chapter 6
        is where your multivariable calculus first gets used. Chapters 8 and 9 are second-order equations and
        resonance. Chapters 10 and 11 treat systems, where gradients, Jacobians and eigenvectors come back. Chapter 12
        is the Laplace transform. Each chapter ends with a few questions, and the <a href="#/sandbox">sandbox</a>{" "}
        will draw any equation you type.
      </p>
    </>
  );
}

export const whatQuiz: Question[] = [
  {
    ask: <>Which of these is a solution of {m`y' = 2y`}?</>,
    options: [m`y = e^{2x} + 1`, m`y = 5e^{2x}`, m`y = e^{x^2}`, m`y = 2x`],
    answer: 1,
    why: (
      <>
        Differentiate {m`5e^{2x}`} and you get {m`10e^{2x}`}, which is twice the function. Adding 1 breaks it: the
        derivative of {m`e^{2x} + 1`} is {m`2e^{2x}`}, but twice the function is {m`2e^{2x} + 2`}.
      </>
    ),
  },
  {
    ask: <>How would you classify {m`y'' + x^2y = \sin x`}?</>,
    options: ["First order, linear", "Second order, nonlinear", "Second order, linear", "Second order, autonomous"],
    answer: 2,
    why: (
      <>
        The highest derivative is the second, and {m`y`} and {m`y''`} each appear once, to the first power. The{" "}
        {m`x^2`} and {m`\sin x`} are functions of the independent variable, which linearity allows. They do stop it
        being autonomous.
      </>
    ),
  },
  {
    ask: "How many initial conditions does it take to pin down one solution of a third-order equation?",
    options: ["One", "Two", "Three", "It depends on whether it is linear"],
    answer: 2,
    why: (
      <>
        One per order: typically {m`y`}, {m`y'`} and {m`y''`} at the starting point. Each integration you would
        need to undo brings in one constant.
      </>
    ),
  },
];
