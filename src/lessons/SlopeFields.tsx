import { useMemo, useState } from "react";
import { Curve, Dot, Fn, Plot, Segments, SlopeField } from "../components/Plot";
import { m, Tex } from "../components/tex";
import { Check, Chips, Figure, type Question, Recap, Slider } from "../components/ui";
import { contour } from "../lib/contour";
import { type V2, fmt } from "../lib/num";
import { through } from "../lib/ode";

const r = String.raw;
const X: V2 = [-4, 4];
const Y: V2 = [-3, 3];

const FIELDS = [
  {
    id: "lin",
    tex: r`y' = x - y`,
    f: (x: number, y: number) => x - y,
    note: (
      <>
        Every solution, wherever it starts, is drawn onto the line {m`y = x - 1`}. That line is itself a solution
        (its slope is 1, and on it {m`x - y = 1`}). Chapter 5 finds the formula: {m`y = x - 1 + Ce^{-x}`}.
      </>
    ),
  },
  {
    id: "logistic",
    tex: r`y' = y(2 - y)`,
    f: (_: number, y: number) => y * (2 - y),
    note: (
      <>
        No {m`x`} on the right, so every row of segments is the same. The flat rows at {m`y = 0`} and {m`y = 2`}{" "}
        are constant solutions. Curves between them rise toward 2 and never reach it; curves below 0 fall away.
      </>
    ),
  },
  {
    id: "circle",
    tex: r`y' = -x/y`,
    f: (x: number, y: number) => -x / y,
    note: (
      <>
        Each segment is perpendicular to the line from the origin, so the solutions are arcs of circles. They stop at
        the {m`x`}-axis, where the slope would be vertical: a solution has to be a <em>function</em> of {m`x`}.
      </>
    ),
  },
  {
    id: "riccati",
    tex: r`y' = x - y^2`,
    f: (x: number, y: number) => x - y * y,
    note: (
      <>
        This one has no solution in terms of elementary functions. The picture doesn&rsquo;t care. On the right, most
        curves funnel onto the upper branch of the parabola {m`x = y^2`}; ones that start too low dive to{" "}
        {m`-\infty`}.
      </>
    ),
  },
];

function FieldFigure() {
  const [id, setId] = useState("lin");
  const [starts, setStarts] = useState<V2[]>([[0, 1]]);
  const [flat, setFlat] = useState(false);
  const field = FIELDS.find((x) => x.id === id)!;
  const curves = useMemo(() => starts.map((p) => through(field.f, p, X, Y)), [starts, field]);
  const nullcline = useMemo(() => (flat ? contour(field.f, 0, X, Y, 80) : []), [flat, field]);

  const pick = (p: V2, phase: "down" | "move") => {
    if (phase === "down") setStarts((s) => [...s.slice(-7), p]);
    else setStarts((s) => [...s.slice(0, -1), p]);
  };

  return (
    <Figure
      title="Click anywhere to start a solution; drag to move it"
      caption="Each little segment has the slope the equation demands at its midpoint. A solution curve is one that agrees with every segment it passes."
    >
      <Chips
        label="Equation"
        value={id}
        onChange={(v) => {
          setId(v);
          setStarts([[0, 1]]);
        }}
        options={FIELDS.map((x) => ({ value: x.id, label: <Tex src={x.tex} /> }))}
      />
      <div className="beside">
        <Plot x={X} y={Y} equal xLabel="x" yLabel="y" onPick={pick} label={`Slope field of ${field.id} with ${starts.length} solution curves`}>
          <SlopeField f={field.f} nx={26} />
          {flat && <Segments segs={nullcline} tone="4" dashed={false} />}
          {curves.map((pts, i) => (
            <Curve key={i} pts={pts} tone="1" weight={i === curves.length - 1 ? "bold" : "normal"} opacity={i === curves.length - 1 ? 1 : 0.55} />
          ))}
          {starts.map((p, i) => (
            <Dot key={i} at={p} tone="1" r={i === starts.length - 1 ? 5 : 3.5} />
          ))}
        </Plot>
        <div className="side">
          <p className="readout" aria-live="polite">
            Latest curve starts at ({fmt(starts.at(-1)![0])}, {fmt(starts.at(-1)![1])}),
            <br />
            where the slope is <strong>{fmt(field.f(...starts.at(-1)!))}</strong>
          </p>
          <div className="controls">
            <button type="button" disabled={starts.length <= 1} onClick={() => setStarts((s) => s.slice(-1))}>
              Clear the others
            </button>
          </div>
          <Check checked={flat} onChange={setFlat}>
            Mark where the slope is zero
          </Check>
          <p className="note">{field.note}</p>
        </div>
      </div>
    </Figure>
  );
}

function WaitFigure() {
  const [c, setC] = useState(1);
  const f = (_: number, y: number) => 3 * Math.cbrt(y) ** 2;
  return (
    <Figure
      title="Where uniqueness fails: many solutions through one point"
      caption="Every one of these curves satisfies the equation and passes through the origin. The solution can sit at zero for as long as it likes and then leave."
    >
      <div className="beside">
        <Plot x={[-1, 4]} y={[-1, 4]} ratio={0.7} xLabel="x" yLabel="y" label={`A solution that stays at zero until x = ${fmt(c)} and then follows a cubic`}>
          <SlopeField f={f} nx={22} />
          <Fn f={(x) => x ** 3} tone="soft" dashed />
          <Fn f={() => 0} tone="soft" dashed />
          <Fn f={(x) => (x < c ? 0 : (x - c) ** 3)} tone="1" weight="bold" n={400} />
          <Dot at={[0, 0]} tone="ink" label="y(0) = 0" dy={18} />
          <Dot at={[c, 0]} tone="1" />
        </Plot>
        <div className="side">
          <Slider label="leaves at x" name="Where the solution leaves zero" value={c} min={0} max={3} step={0.05} onChange={setC} />
          <p className="readout">
            <Tex src={r`y' = 3y^{2/3},\quad y(0) = 0`} />
            <br />
            <Tex src={r`y = \begin{cases} 0 & x < ${fmt(c)} \\ (x - ${fmt(c)})^3 & x \ge ${fmt(c)} \end{cases}`} />
          </p>
          <p className="note">
            Here {m`f(x, y) = 3y^{2/3}`} is continuous, but {m`\partial f/\partial y = 2y^{-1/3}`} blows up on the
            line {m`y = 0`}. That is exactly the hypothesis the theorem needs, and exactly where the curves merge.
          </p>
        </div>
      </div>
    </Figure>
  );
}

export function SlopeFields() {
  return (
    <>
      <Recap>
        <p>
          The equation {m`y' = f(x, y)`} hands you a slope at every point of the plane. Draw them all and you can see
          every solution at once, without solving anything. Where {m`f`} and {m`\partial f/\partial y`} are
          continuous, exactly one solution passes through each point, so solution curves never cross.
        </p>
      </Recap>

      <p>
        A first-order equation solved for the derivative, {m`y' = f(x, y)`}, is a machine: give it a point, and it
        returns the slope a solution must have if it passes through that point. A <strong>slope field</strong> (or
        direction field) is what you get by running the machine on a grid and drawing a short segment with each
        answer. Solving the equation means threading a curve through the field so that it is tangent to the segments
        all the way along.
      </p>

      <FieldFigure />

      <h2>Reading a field without solving it</h2>
      <p>Most of what you want to know about solutions can be read straight off the right-hand side.</p>
      <ul>
        <li>
          <strong>Where is the slope zero?</strong> The curve {m`f(x, y) = 0`} is called a nullcline. Solutions cross
          it horizontally, so their peaks and troughs lie on it. Tick the box above to see it.
        </li>
        <li>
          <strong>What does the sign do?</strong> On one side of the nullcline solutions rise, on the other they
          fall. For {m`y' = x - y`}, anything above the line {m`y = x`} is heading down and anything below is heading
          up.
        </li>
        <li>
          <strong>Is a variable missing?</strong> If {m`f`} has no {m`y`}, the field is the same along every vertical
          line and the equation is just an antiderivative problem. If it has no {m`x`}, the field is the same along
          every horizontal line, and chapter 7 squeezes the whole story onto a single axis.
        </li>
      </ul>

      <h2>Curves that never cross</h2>
      <p>
        You will have noticed that the curves you drew crowd together but never touch. That is a theorem, and it is
        the one piece of theory worth carrying around.
      </p>
      <p>
        <strong>Existence and uniqueness.</strong> If {m`f`} and its partial derivative {m`\partial f/\partial y`}{" "}
        are continuous in a rectangle around {m`(x_0, y_0)`}, then the initial value problem {m`y' = f(x, y)`},{" "}
        {m`y(x_0) = y_0`} has exactly one solution on some interval around {m`x_0`}.
      </p>
      <p>
        Two consequences are used constantly. First, a constant solution is a wall: in {m`y' = y(2 - y)`} nothing
        that starts between 0 and 2 can ever leave, because leaving would mean crossing a solution. Second, if you
        find a solution by any means at all, you have found <em>the</em> solution. The hypothesis on{" "}
        {m`\partial f/\partial y`} is not decoration, as this example shows.
      </p>

      <WaitFigure />

      <p>
        The theorem also promises only &ldquo;some interval&rdquo;. A solution can exist, be unique, and still not
        last: chapter 4 has one that reaches infinity in finite time.
      </p>
    </>
  );
}

export const slopeQuiz: Question[] = [
  {
    ask: <>In the slope field of {m`y' = x - y`}, what do the segments along the line {m`y = x`} look like?</>,
    options: ["They are horizontal", "They have slope 1, along the line", "They are vertical", "They point every which way"],
    answer: 0,
    why: (
      <>
        On that line {m`x - y = 0`}, so the slope is zero. It is the nullcline. The line that solutions actually
        settle onto is {m`y = x - 1`}, where the slope is 1.
      </>
    ),
  },
  {
    ask: <>A solution of {m`y' = y(2 - y)`} starts at {m`y(0) = 0.5`}. Can it ever reach {m`y = 2`}?</>,
    options: [
      "Yes, in finite time",
      <>No: {m`y = 2`} is itself a solution, and solutions cannot touch</>,
      "Yes, and then it overshoots and comes back",
      "Only if the step size is small enough",
    ],
    answer: 1,
    why: (
      <>
        The constant function {m`y = 2`} satisfies the equation, and uniqueness forbids two solutions sharing a
        point. The curve climbs toward 2 forever and gets as close as you like.
      </>
    ),
  },
  {
    ask: "For which of these initial value problems does the theorem fail to guarantee a unique solution?",
    options: [
      <>{m`y' = x^2 + y^2,\ y(0) = 0`}</>,
      <>{m`y' = \sin(xy),\ y(1) = 2`}</>,
      <>{m`y' = \sqrt{|y|},\ y(0) = 0`}</>,
      <>{m`y' = y,\ y(0) = 0`}</>,
    ],
    answer: 2,
    why: (
      <>
        {m`\partial f/\partial y`} for {m`\sqrt{|y|}`} is unbounded near {m`y = 0`}, which is where this problem
        starts. And indeed both {m`y = 0`} and {m`y = x^2/4`} (for {m`x \ge 0`}) solve it. The others have smooth
        right-hand sides.
      </>
    ),
  },
];
