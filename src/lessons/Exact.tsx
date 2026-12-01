import { useMemo, useState } from "react";
import { Handle, Plot, Seg, Segments, SlopeField } from "../components/Plot";
import { dm, m, Tex } from "../components/tex";
import { Check, Chips, Figure, type Question, Recap, Steps } from "../components/ui";
import { contour } from "../lib/contour";
import { type V2, fmt } from "../lib/num";

const r = String.raw;
const X: V2 = [-3, 3];
const Y: V2 = [-3, 3];

interface Potential {
  id: string;
  F: (x: number, y: number) => number;
  M: (x: number, y: number) => number;
  N: (x: number, y: number) => number;
  texF: string;
  texEq: string;
  levels: number[];
}

const POTENTIALS: Potential[] = [
  {
    id: "circle",
    F: (x: number, y: number) => x * x + y * y,
    M: (x: number) => 2 * x,
    N: (_: number, y: number) => 2 * y,
    texF: r`x^2 + y^2`,
    texEq: r`2x\,dx + 2y\,dy = 0`,
    levels: [0.25, 1, 2.25, 4, 6.25, 9, 12.25],
  },
  {
    id: "saddle",
    F: (x: number, y: number) => x * y,
    M: (_: number, y: number) => y,
    N: (x: number) => x,
    texF: r`xy`,
    texEq: r`y\,dx + x\,dy = 0`,
    levels: [-5, -3, -1.5, -0.5, 0.5, 1.5, 3, 5],
  },
  {
    id: "ellipse",
    F: (x: number, y: number) => x * x - x * y + y * y,
    M: (x: number, y: number) => 2 * x - y,
    N: (x: number, y: number) => 2 * y - x,
    texF: r`x^2 - xy + y^2`,
    texEq: r`(2x - y)\,dx + (2y - x)\,dy = 0`,
    levels: [0.3, 1, 2.2, 4, 6.5, 10, 15],
  },
  {
    id: "fish",
    F: (x: number, y: number) => (y * y) / 2 + x ** 3 / 3 - x,
    M: (x: number) => x * x - 1,
    N: (_: number, y: number) => y,
    texF: r`\tfrac12y^2 + \tfrac13x^3 - x`,
    texEq: r`(x^2 - 1)\,dx + y\,dy = 0`,
    levels: [-4, -2, -0.5, -0.2, 0.2, 2 / 3, 1.5, 3, 5],
  },
];

function LevelFigure() {
  const [id, setId] = useState("circle");
  const [p, setP] = useState<V2>([1.5, 1]);
  const [field, setField] = useState(true);
  const pot = POTENTIALS.find((x) => x.id === id)!;
  const family = useMemo(() => pot.levels.flatMap((c) => contour(pot.F, c, X, Y, 70)), [pot]);
  const C = pot.F(...p);
  const mine = useMemo(() => contour(pot.F, C, X, Y, 90), [pot, C]);
  const g: V2 = [pot.M(...p), pot.N(...p)];
  const len = Math.hypot(...g);
  const scale = len > 1e-9 ? Math.min(0.35, 1.5 / len) : 0;
  const tangent: V2 = len > 1e-9 ? [(g[1] / len) * 0.7, (-g[0] / len) * 0.7] : [0, 0];

  return (
    <Figure
      title="Solutions as level curves: drag the point"
      caption="The grey curves are level curves of F, like contour lines on a map. The slope-field segments lie along them, and the gradient (teal) always points straight across."
    >
      <Chips label="Potential function" value={id} onChange={setId} options={POTENTIALS.map((x) => ({ value: x.id, label: <Tex src={`F = ${x.texF}`} /> }))} />
      <div className="beside">
        <Plot x={X} y={Y} equal xLabel="x" yLabel="y" label={`Level curves of F = ${pot.id}, with the one through (${fmt(p[0])}, ${fmt(p[1])}) picked out`}>
          {field && <SlopeField f={(x, y) => -pot.M(x, y) / pot.N(x, y)} nx={22} />}
          <Segments segs={family} tone="soft" weight="thin" />
          <Segments segs={mine} tone="1" weight="bold" />
          <Seg a={[p[0] - tangent[0], p[1] - tangent[1]]} b={[p[0] + tangent[0], p[1] + tangent[1]]} tone="ink" />
          <Seg a={p} b={[p[0] + g[0] * scale, p[1] + g[1] * scale]} tone="2" arrow weight="bold" />
          <Handle at={p} onDrag={setP} snap={0.05} name="A point on a solution curve" />
        </Plot>
        <div className="side">
          <p className="readout" aria-live="polite">
            <Tex src={pot.texEq} />
            <br />
            <span className="ink-1">
              solution: <Tex src={`${pot.texF} = ${fmt(C)}`} />
            </span>
            <br />
            <span className="ink-2">∇F = ({fmt(g[0])}, {fmt(g[1])})</span>
            <br />
            slope −M/N = <strong>{Math.abs(g[1]) < 1e-9 ? (len < 1e-9 ? "undefined" : "vertical") : fmt(-g[0] / g[1])}</strong>
          </p>
          <Check checked={field} onChange={setField}>
            Show the slope field
          </Check>
          <p className="note">
            {len < 1e-9
              ? "The gradient is zero here: a critical point of F, where the level curve is a single point or a crossing and the equation gives no direction."
              : "Moving along the red curve doesn't change F, so the direction of travel has zero dot product with the gradient. That one sentence is the whole method."}
          </p>
        </div>
      </div>
    </Figure>
  );
}

const TESTS = [
  { id: "a", M: r`2xy`, N: r`x^2`, My: r`2x`, Nx: r`2x`, F: r`x^2y`, note: null },
  {
    id: "b",
    M: r`y`,
    N: r`-x`,
    My: r`1`,
    Nx: r`-1`,
    F: null,
    note: (
      <>
        The vector field {m`(y, -x)`} circles the origin. Its curl is not zero, so it can&rsquo;t be the gradient of
        anything. But multiply the equation by {m`1/x^2`} and it becomes exact, with {m`F = -y/x`}: the solutions are
        the lines {m`y = Cx`}.
      </>
    ),
  },
  { id: "c", M: r`y\cos x`, N: r`\sin x`, My: r`\cos x`, Nx: r`\cos x`, F: r`y\sin x`, note: null },
  { id: "d", M: r`x + y`, N: r`x - y`, My: r`1`, Nx: r`1`, F: r`\tfrac12x^2 + xy - \tfrac12y^2`, note: null },
  {
    id: "e",
    M: r`y^2`,
    N: r`x^2`,
    My: r`2y`,
    Nx: r`2x`,
    F: null,
    note: (
      <>
        Not exact as it stands, although it is separable. Dividing by {m`x^2y^2`} gives{" "}
        {m`x^{-2}\,dx + y^{-2}\,dy = 0`}, which is exact: separating variables is a special case of finding an
        integrating factor.
      </>
    ),
  },
];

function TestFigure() {
  const [id, setId] = useState("a");
  const t = TESTS.find((x) => x.id === id)!;
  return (
    <Figure title="Exact or not? Compare the cross-partials">
      <Chips label="Equation" value={id} onChange={setId} options={TESTS.map((x) => ({ value: x.id, label: <Tex src={`(${x.M})\\,dx + (${x.N})\\,dy = 0`} /> }))} />
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>M</th>
              <th>N</th>
              <th>∂M/∂y</th>
              <th>∂N/∂x</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                <Tex src={t.M} />
              </td>
              <td>
                <Tex src={t.N} />
              </td>
              <td className="ink-3">
                <Tex src={t.My} />
              </td>
              <td className="ink-3">
                <Tex src={t.Nx} />
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p className="verdict" aria-live="polite">
        {t.F ? (
          <>
            <strong className="ink-2">Exact.</strong> The cross-partials agree, and the solutions are{" "}
            <Tex src={`${t.F} = C`} />.
          </>
        ) : (
          <>
            <strong className="ink-1">Not exact.</strong> {t.note}
          </>
        )}
      </p>
    </Figure>
  );
}

export function Exact() {
  return (
    <>
      <Recap>
        <p>
          Write the equation as {m`M(x, y)\,dx + N(x, y)\,dy = 0`}. If {m`\partial M/\partial y = \partial N/\partial x`},
          then {m`(M, N)`} is the gradient of some function {m`F`}, and the solutions are its level curves:
        </p>
        {dm`F(x, y) = C, \qquad \text{where } F_x = M \text{ and } F_y = N.`}
        <p>Finding {m`F`} is the same job as finding a potential function for a conservative vector field.</p>
      </Recap>

      <p>
        Start from the answer and work backwards. Take any function of two variables, {m`F(x, y)`}, and one of its
        level curves, {m`F(x, y) = C`}. Along that curve {m`y`} is implicitly a function of {m`x`}, and
        differentiating with the multivariable chain rule gives
      </p>
      {dm`F_x + F_y\,\frac{dy}{dx} = 0.`}
      <p>
        So every level curve of {m`F`} is a solution of the differential equation {m`M + N\,y' = 0`} with{" "}
        {m`M = F_x`} and {m`N = F_y`}. It is usually written symmetrically as {m`M\,dx + N\,dy = 0`}, which is just
        the statement that the total differential {m`dF`} vanishes along a solution.
      </p>

      <LevelFigure />

      <p>
        Try the last preset. Its level curves include closed loops around {m`(1, 0)`}, where {m`F`} has a minimum,
        and a curve that crosses itself at the saddle point {m`(-1, 0)`}. Minima and saddles of {m`F`} are going to
        become centres and saddles of a system in chapter 11.
      </p>

      <h2>Running it forwards</h2>
      <p>
        Given {m`M\,dx + N\,dy = 0`}, the question is whether there is an {m`F`} with {m`F_x = M`} and{" "}
        {m`F_y = N`}. You have met this question before: it asks whether the vector field {m`(M, N)`} is
        conservative. And you know the test. Mixed partials are equal, {m`F_{xy} = F_{yx}`}, so a gradient field must
        have
      </p>
      {dm`\frac{\partial M}{\partial y} = \frac{\partial N}{\partial x},`}
      <p>
        and on a region without holes that condition is also enough. An equation that passes is called{" "}
        <strong>exact</strong>.
      </p>

      <TestFigure />

      <Steps
        title={<>Worked example: <span className="keep-case"><Tex src={r`(2xy + 3)\,dx + (x^2 - 1)\,dy = 0`} /></span></>}
        steps={[
          { head: "Test for exactness.", body: <>{dm`\frac{\partial}{\partial y}(2xy + 3) = 2x, \qquad \frac{\partial}{\partial x}(x^2 - 1) = 2x`}<p>They match, so an {m`F`} exists.</p></> },
          { head: "Integrate M with respect to x, holding y fixed.", body: <>{dm`F = \int (2xy + 3)\,dx = x^2y + 3x + g(y)`}<p>The &ldquo;constant&rdquo; of a partial integration is an unknown function of the other variable.</p></> },
          { head: "Differentiate with respect to y and match it to N.", body: <>{dm`F_y = x^2 + g'(y) = x^2 - 1 \quad\Longrightarrow\quad g'(y) = -1,\ \ g(y) = -y`}<p>If any {m`x`} had survived in {m`g'`}, the equation was not exact after all.</p></> },
          { head: "Write down the level curves.", body: <>{dm`x^2y + 3x - y = C`}<p>This one can even be solved: {m`y = \dfrac{C - 3x}{x^2 - 1}`}.</p></> },
        ]}
      />

      <h2>When the test fails</h2>
      <p>
        Multiplying an equation through by a function doesn&rsquo;t change its solutions but can change whether it
        is exact. A multiplier that makes it exact is an <strong>integrating factor</strong>, and you have already
        used one. Write the linear equation {m`y' + py = q`} as {m`(py - q)\,dx + dy = 0`}. Here{" "}
        {m`M_y = p`} and {m`N_x = 0`}: not exact. Multiply by {m`\mu(x)`} and the test becomes{" "}
        {m`\mu p = \mu'`}, which is precisely the equation chapter 5 solved to get {m`\mu = e^{\int p\,dx}`}. Chapter
        5 was this chapter in disguise.
      </p>
      <p>
        There is a physical reading too. {m`F`} is a quantity that stays constant along every solution: a{" "}
        <strong>conserved quantity</strong>. When the equation describes motion, {m`F`} is typically the energy, and
        the level-curve picture above is how you will read a frictionless pendulum in chapter 11.
      </p>
    </>
  );
}

export const exactQuiz: Question[] = [
  {
    ask: <>Is {m`(2x + y)\,dx + (x + 6y)\,dy = 0`} exact?</>,
    options: [
      <>Yes: {m`M_y`} and {m`N_x`} both equal 1</>,
      <>No: {m`M_x = 2`} but {m`N_y = 6`}</>,
      <>No: {m`M_y = 1`} but {m`N_x = 6`}</>,
      "It can't be decided without solving it",
    ],
    answer: 0,
    why: (
      <>
        The test compares the <em>cross</em> partials: {m`M`} differentiated in {m`y`}, {m`N`} in {m`x`}. Both are
        1.
      </>
    ),
  },
  {
    ask: "What are the solutions of that equation?",
    options: [m`x^2 + 2xy + 3y^2 = C`, m`x^2y + 3xy^2 = C`, m`x^2 + xy + 3y^2 = C`, m`2x + 6y = C`],
    answer: 2,
    why: (
      <>
        Integrating {m`M`} in {m`x`} gives {m`F = x^2 + xy + g(y)`}; then {m`F_y = x + g' = x + 6y`} makes{" "}
        {m`g = 3y^2`}. Check by taking both partials of {m`x^2 + xy + 3y^2`}.
      </>
    ),
  },
  {
    ask: <>At a point on a solution curve of an exact equation, the vector {m`(M, N)`} is</>,
    options: ["tangent to the curve", "perpendicular to the curve", "zero", "pointing toward the origin"],
    answer: 1,
    why: (
      <>
        {m`(M, N) = \nabla F`}, and a gradient is perpendicular to the level curves of its function. The solution
        curve runs along {m`(N, -M)`}.
      </>
    ),
  },
];
