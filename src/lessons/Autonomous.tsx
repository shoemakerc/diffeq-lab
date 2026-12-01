import { useMemo, useState } from "react";
import { Arrow, Curve, Dot, Fn, HLine, Handle, Label, Plot, VLine } from "../components/Plot";
import { dm, m } from "../components/tex";
import { Figure, type Question, Recap, Slider } from "../components/ui";
import { type V2, fmt } from "../lib/num";
import { march } from "../lib/ode";

const K = 4;
const STARTS = [0.25, 0.75, 1.25, 1.75, 2.25, 2.75, 3.25, 3.75, 4.25, 4.75];
const ARROWS = [0.3, 0.8, 1.3, 1.8, 2.3, 2.8, 3.3, 3.8, 4.3, 4.8];

/** A solution in time, stopped if the stock hits zero. */
function run(f: (y: number) => number, y0: number): V2[] {
  const pts = march((_, y) => f(y), 0, y0, 0.05, 280);
  const dead = pts.findIndex(([, y]) => y <= 0);
  if (dead < 0) return pts;
  const end: V2 = [pts[dead][0], 0];
  return [...pts.slice(0, dead), end];
}

function FisheryFigures() {
  const [h, setH] = useState(0.5);
  const [y0, setY0] = useState(1.5);
  const f = (y: number) => y * (1 - y / K) - h;
  const root = h <= 1 ? 2 * Math.sqrt(1 - h) : null;
  const stable = root === null ? null : 2 + root;
  const unstable = root === null ? null : 2 - root;
  const family = useMemo(() => STARTS.map((s) => run((y) => y * (1 - y / K) - h, s)), [h]);
  const mine = run(f, y0);

  const verdict =
    root === null
      ? "No equilibria are left. Whatever the stock, the catch outruns the growth, and every solution ends at zero."
      : root < 0.02
        ? "The two equilibria have merged into one that attracts from above and repels from below. This is the tipping point."
        : y0 < unstable! - 1e-9
          ? `Below the threshold at ${fmt(unstable!)} the stock can't replace what is caught, and it collapses.`
          : `Above the threshold at ${fmt(unstable!)}, the stock settles at ${fmt(stable!)}.`;

  return (
    <>
      <Figure
        title="A fishery with a fixed catch: raise the harvest"
        caption="Left: the rate of change as a function of the stock, with the phase line along the horizontal axis. Right: the same information unrolled in time. Filled dots are stable equilibria, hollow ones unstable."
      >
        <div className="controls">
          <Slider label="harvest h" value={h} min={0} max={1.4} step={0.01} onChange={setH} />
        </div>
        <div className="duo">
          <div>
            <p className="plot-cap">rate of change against stock</p>
            <Plot x={[0, 5]} y={[-1.5, 1.25]} ratio={0.8} xLabel="y" yLabel="y′" label={`The rate of change y times (1 minus y over 4) minus ${fmt(h)}, plotted against y`}>
              <Fn f={f} tone="1" weight="bold" />
              {ARROWS.map((y) => (
                <Arrow key={y} at={[y, 0]} dir={[Math.sign(f(y)), 0]} tone="ink" size={8} />
              ))}
              {unstable !== null && root! >= 0.02 && <Dot at={[unstable, 0]} tone="4" hollow r={5.5} />}
              {stable !== null && <Dot at={[stable, 0]} tone="2" hollow={root! < 0.02} r={5.5} />}
            </Plot>
          </div>
          <div>
            <p className="plot-cap">stock against time (drag the start)</p>
            <Plot x={[0, 14]} y={[0, 5]} ratio={0.8} xLabel="t" yLabel="y" label={`Solutions over time with harvest ${fmt(h)}`}>
              {stable !== null && <HLine y={stable} tone="2" dashed />}
              {unstable !== null && <HLine y={unstable} tone="4" dashed />}
              {family.map((pts, i) => (
                <Curve key={i} pts={pts} tone="soft" weight="thin" />
              ))}
              <Curve pts={mine} tone="1" weight="bold" />
              <Handle at={[0, y0]} onDrag={([, y]) => setY0(Math.max(0.05, y))} lock="x" snap={0.05} name="Starting stock" />
            </Plot>
          </div>
        </div>
        <p className="verdict" aria-live="polite">
          {verdict}
        </p>
      </Figure>

      <h2>The whole story in one diagram</h2>
      <p>
        Plot where the equilibria are against the harvest rate and you get a <strong>bifurcation diagram</strong>.
        Click or drag in it to change {m`h`}; the figure above follows.
      </p>
      <Figure
        title="Equilibria against harvest rate"
        caption="Solid: stable. Dashed: unstable. At h = 1 the two branches meet and annihilate, which is called a saddle-node bifurcation. To the right of it there is nothing to settle on."
      >
        <Plot x={[0, 1.4]} y={[0, 5]} ratio={0.42} xLabel="harvest h" yLabel="equilibrium stock" onPick={([x]) => setH(Math.round(x * 100) / 100)} label="Bifurcation diagram: equilibrium stock against harvest rate">
          <Fn f={(x) => 2 + 2 * Math.sqrt(1 - x)} from={0} to={1} tone="2" weight="bold" n={300} />
          <Fn f={(x) => 2 - 2 * Math.sqrt(1 - x)} from={0} to={1} tone="4" dashed n={300} />
          <VLine x={h} tone="1" />
          {stable !== null && <Dot at={[h, stable]} tone="2" />}
          {unstable !== null && <Dot at={[h, unstable]} tone="4" hollow />}
          <Label at={[1.2, 2.5]} anchor="middle">
            collapse
          </Label>
        </Plot>
      </Figure>
    </>
  );
}

export function Autonomous() {
  return (
    <>
      <Recap>
        <p>
          For an autonomous equation {m`y' = f(y)`}, the zeros of {m`f`} are constant solutions, called{" "}
          <strong>equilibria</strong>. Between them the sign of {m`f`} says which way solutions move. An equilibrium{" "}
          {m`y^*`} is stable if {m`f'(y^*) < 0`} and unstable if {m`f'(y^*) > 0`}.
        </p>
      </Recap>

      <p>
        When the right-hand side doesn&rsquo;t mention the independent variable, the rule for change is the same at
        every moment. Shift a solution sideways in time and it is still a solution. So the only thing that matters
        about a solution is which values of {m`y`} it passes through and in which direction, and that can be drawn
        on a single axis: the <strong>phase line</strong>.
      </p>
      <p>The recipe is short.</p>
      <ul>
        <li>Solve {m`f(y) = 0`}. Each root is an equilibrium: start there and you stay there.</li>
        <li>
          Between consecutive roots {m`f`} can&rsquo;t change sign, so solutions there are monotonic. Mark an arrow
          pointing up the axis where {m`f > 0`} and down it where {m`f < 0`}.
        </li>
        <li>
          Arrows pointing in from both sides: <strong>stable</strong>. Out on both sides: <strong>unstable</strong>.
          In on one side and out on the other: <strong>semistable</strong>.
        </li>
      </ul>
      <p>
        No integration is needed, and the method gives exactly what you usually want to know: where things end up.
      </p>

      <h2>A fishery</h2>
      <p>
        Take a fish stock {m`y`} that would grow logistically toward a carrying capacity of 4 (thousand tonnes,
        say), and remove a constant catch {m`h`} per unit time:
      </p>
      {dm`\frac{dy}{dt} = y\left(1 - \frac{y}{4}\right) - h.`}
      <p>
        Harvesting lowers the growth parabola by {m`h`}. Its two crossings with the axis are the equilibria, at{" "}
        {m`y^* = 2 \pm 2\sqrt{1 - h}`}.
      </p>

      <FisheryFigures />

      <p>
        The uncomfortable lesson is how quiet the approach to {m`h = 1`} is. The largest catch the stock can sustain
        is exactly 1, taken when the stock sits at 2. But at that setting the stable equilibrium and the collapse
        threshold are the same point, so the smallest bad year tips the stock over, and nothing in the smooth
        dependence on {m`h`} gave warning. Try {m`h = 1.02`} and watch how long the solutions linger near 2 before
        they go.
      </p>

      <h2>Why the derivative test works</h2>
      <p>
        Near an equilibrium, replace {m`f`} by its tangent line. With {m`u = y - y^*`} the distance from equilibrium,{" "}
        {m`f(y) \approx f'(y^*)\,u`}, so
      </p>
      {dm`u' \approx f'(y^*)\,u \quad\Longrightarrow\quad u \approx u_0\,e^{f'(y^*)t}.`}
      <p>
        A negative derivative means the disturbance decays exponentially; a positive one means it grows. When{" "}
        {m`f'(y^*) = 0`} the tangent line says nothing and you have to look at the sign of {m`f`} directly, which is
        the semistable case. This move, swapping a nonlinear function for its linear approximation at an
        equilibrium, is called <strong>linearization</strong>. In chapter 11 the derivative becomes a Jacobian matrix
        and the sign of {m`f'`} becomes the signs of its eigenvalues, but the idea is this one.
      </p>
    </>
  );
}

export const autonomousQuiz: Question[] = [
  {
    ask: <>For {m`y' = y(2 - y)`}, the equilibrium {m`y = 2`} is</>,
    options: ["stable", "unstable", "semistable", "not an equilibrium"],
    answer: 0,
    why: (
      <>
        {m`f'(y) = 2 - 2y`}, which is {m`-2`} at {m`y = 2`}. Or read the signs: {m`f`} is positive just below 2 and
        negative just above, so both sides push toward it.
      </>
    ),
  },
  {
    ask: <>For {m`y' = y^2`}, the equilibrium {m`y = 0`} is</>,
    options: ["stable", "unstable", "semistable", "impossible to classify"],
    answer: 2,
    why: (
      <>
        {m`y^2`} is positive on both sides of zero, so solutions always increase: those starting below 0 climb toward
        it, and those starting above run away. Here {m`f'(0) = 0`}, so the derivative test is silent.
      </>
    ),
  },
  {
    ask: <>In the fishery model with {m`h = 0.75`}, the equilibria are at 1 and 3. A stock that starts at 0.9 will</>,
    options: ["rise to 1 and stay there", "rise to 3", "fall to zero", "oscillate between 1 and 3"],
    answer: 2,
    why: (
      <>
        The lower equilibrium is unstable: it is a threshold, not a resting place. Below it {m`y' < 0`}, so the
        stock falls, and keeps falling. First-order autonomous equations can never oscillate, because a solution
        can&rsquo;t reverse direction without passing through an equilibrium.
      </>
    ),
  },
];
