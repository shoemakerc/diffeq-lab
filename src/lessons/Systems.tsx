import { useMemo, useState } from "react";
import { Flow, ring } from "../components/Flow";
import { Arrow, Band, Curve, Fn, Handle, Label, Plot, Seg, VecField } from "../components/Plot";
import { dm, m, Tex } from "../components/tex";
import { Chips, Figure, type Question, Recap, Slider } from "../components/ui";
import { type V2, fmt, tx } from "../lib/num";
import { orbit } from "../lib/ode";
import { type M2, classify, linearField } from "../lib/planar";
import { lead, term } from "../lib/second";

const r = String.raw;
const X: V2 = [-4, 4];
const Y: V2 = [-4, 4];
const SEEDS = [...ring(2.6, 12), ...ring(0.9, 4, 0.9)];

const PRESETS: { id: string; label: string; A: M2 }[] = [
  { id: "saddle", label: "Saddle", A: [[1, 1], [4, 1]] },
  { id: "sink", label: "Sink", A: [[-2, 1], [1, -2]] },
  { id: "source", label: "Source", A: [[2, 0.5], [0.5, 1]] },
  { id: "spiral", label: "Spiral sink", A: [[-0.5, -2], [2, -0.5]] },
  { id: "spiral-out", label: "Spiral source", A: [[0.3, -1.5], [1.5, 0.3]] },
  { id: "centre", label: "Centre", A: [[1, -2], [2.5, -1]] },
  { id: "defective", label: "Repeated eigenvalue", A: [[-1, 1], [0, -1]] },
];

const matrixTex = (A: M2) => r`\begin{pmatrix} ${tx(A[0][0])} & ${tx(A[0][1])} \\ ${tx(A[1][0])} & ${tx(A[1][1])} \end{pmatrix}`;

/** The picture shared by both figures: direction field, a family of trajectories, eigenvector lines, and one you steer. */
function Portrait({ A, start, onStart, label }: { A: M2; start: V2; onStart: (p: V2) => void; label: string }) {
  const F = linearField(A);
  const info = classify(A);
  const key = A.flat().join(",");
  const mine = useMemo(
    () => orbit(linearField(A), start, X, Y, 25, 0.01),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key, start[0], start[1]],
  );
  return (
    <Plot x={X} y={Y} equal xLabel="x" yLabel="y" label={label}>
      <VecField F={F} nx={15} />
      <Flow F={F} seeds={SEEDS} x={X} y={Y} deps={[key]} />
      {info.lines.map((l, i) => (
        <Seg key={i} a={[-6 * l.dir[0], -6 * l.dir[1]]} b={[6 * l.dir[0], 6 * l.dir[1]]} tone="4" />
      ))}
      {info.lines.map((l, i) => (
        <Arrow key={`a${i}`} at={[2.9 * l.dir[0], 2.9 * l.dir[1]]} dir={[Math.sign(l.value) * l.dir[0], Math.sign(l.value) * l.dir[1]]} tone="4" />
      ))}
      <Curve pts={mine} tone="1" weight="bold" />
      <Arrow at={mine[Math.min(mine.length - 1, 30)]} dir={F(mine[Math.min(mine.length - 1, 30)])} tone="1" />
      <Handle at={start} onDrag={onStart} snap={0.1} name="Starting point of the trajectory" />
    </Plot>
  );
}

function MatrixFigure() {
  const [A, setA] = useState<M2>(PRESETS[0].A);
  const [start, setStart] = useState<V2>([-2, 3]);
  const info = classify(A);
  const preset = PRESETS.find((p) => p.A.flat().join() === A.flat().join())?.id ?? null;
  const set = (i: 0 | 1, j: 0 | 1) => (v: number) => {
    const next: M2 = [[...A[0]], [...A[1]]];
    next[i][j] = v;
    setA(next);
  };
  const names = [["a", "b"], ["c", "d"]];

  return (
    <Figure
      title="A linear system and its phase portrait"
      caption="Grey arrows show the direction of motion at each point. Purple lines are eigenvector directions, where motion is straight in or straight out. Drag the red point to start a trajectory anywhere."
    >
      <Chips label="Examples" value={preset} onChange={(id) => setA(PRESETS.find((p) => p.id === id)!.A)} options={PRESETS.map((p) => ({ value: p.id, label: p.label }))} />
      <div className="beside">
        <Portrait A={A} start={start} onStart={setStart} label={`Phase portrait of a ${info.kind}`} />
        <div className="side">
          <div className="quad">
            {([0, 1] as const).flatMap((i) =>
              ([0, 1] as const).map((j) => (
                <Slider key={`${i}${j}`} label={<i>{names[i][j]}</i>} name={`Matrix entry ${names[i][j]}`} value={A[i][j]} min={-3} max={3} step={0.1} onChange={set(i, j)} />
              )),
            )}
          </div>
          <p className="readout" aria-live="polite">
            <Tex src={r`\mathbf{x}' = ${matrixTex(A)}\mathbf{x}`} />
            <br />
            trace {fmt(info.tr)}, determinant {fmt(info.det)}
            <br />
            <strong>
              <Tex src={info.lambda} />
            </strong>
          </p>
          <p className="verdict">
            <strong>{info.kind[0].toUpperCase() + info.kind.slice(1)}.</strong> {info.story}
          </p>
        </div>
      </div>
    </Figure>
  );
}

function TraceDetFigure() {
  const [td, setTd] = useState<V2>([-1, 2]);
  const [start, setStart] = useState<V2>([2.5, 1]);
  const [T, D] = td;
  const A: M2 = [[0, 1], [-D, T]];
  const info = classify(A);
  return (
    <Figure
      title="The trace–determinant plane: drag the point"
      caption="Every 2×2 matrix sits somewhere on the left-hand map, and where it sits fixes the type of its portrait. The stable ones are exactly the top-left quadrant."
    >
      <div className="duo">
        <div>
          <p className="plot-cap">determinant against trace</p>
          <Plot x={[-4, 4]} y={[-3, 5]} equal xLabel="trace" yLabel="det" label={`Trace ${fmt(T)} and determinant ${fmt(D)}: a ${info.kind}`}>
            <Band x1={0} y0={0} tone="2" />
            <Fn f={(t) => (t * t) / 4} tone="4" />
            <Label at={[0, -1.6]} anchor="middle">
              saddles
            </Label>
            <Label at={[-2.1, 3.6]} anchor="middle">
              spiral sinks
            </Label>
            <Label at={[2.1, 3.6]} anchor="middle">
              spiral sources
            </Label>
            <Label at={[-3.9, 0.9]}>sinks</Label>
            <Label at={[3.9, 0.9]} anchor="end">
              sources
            </Label>
            <Label at={[0.15, 4.6]} tone="4">
              centres
            </Label>
            <Handle at={td} onDrag={setTd} snap={0.1} name="Trace and determinant" />
          </Plot>
        </div>
        <div>
          <p className="plot-cap">
            portrait of <Tex src={r`x' = y,\ \ y' = ${lead(term(-D, "x") + term(T, "y"))}`} />
          </p>
          <Portrait A={A} start={start} onStart={setStart} label={`Phase portrait of a ${info.kind}`} />
        </div>
      </div>
      <p className="readout" aria-live="polite">
        <Tex src={r`\lambda^2${term(-T, r`\lambda`)}${D === 0 ? "" : ` ${D < 0 ? "-" : "+"} ${tx(Math.abs(D))}`} = 0`} />
        {"  "}
        <span className="controls-note">gives</span>
        {"  "}
        <strong>
          <Tex src={info.lambda} />
        </strong>
      </p>
      <p className="verdict">
        <strong>{info.kind[0].toUpperCase() + info.kind.slice(1)}.</strong> {info.story}
      </p>
    </Figure>
  );
}

export function Systems() {
  return (
    <>
      <Recap>
        <p>
          A linear system {m`\mathbf{x}' = A\mathbf{x}`} is solved by eigenvalues and eigenvectors: if{" "}
          {m`A\mathbf{v} = \lambda\mathbf{v}`}, then {m`\mathbf{x} = e^{\lambda t}\mathbf{v}`} is a solution, and the
          general solution is a combination of these.
        </p>
        {dm`\mathbf{x}(t) = c_1e^{\lambda_1t}\mathbf{v}_1 + c_2e^{\lambda_2t}\mathbf{v}_2`}
        <p>
          The signs of the eigenvalues (their real parts, if complex) decide whether the origin attracts, repels or
          does one of each.
        </p>
      </Recap>

      <p>
        Most real problems involve several quantities that change one another: predators and prey, the currents in
        two loops of a circuit, a position and a velocity. Two unknown functions give a <strong>system</strong>:
      </p>
      {dm`\begin{aligned} x' &= ax + by \\ y' &= cx + dy \end{aligned} \qquad\text{or}\qquad \mathbf{x}' = A\mathbf{x}, \quad A = \begin{pmatrix} a & b \\ c & d \end{pmatrix}.`}
      <p>
        Think of {m`(x, y)`} as a point in the plane, the <strong>phase plane</strong>. The system assigns a
        velocity vector {m`A\mathbf{x}`} to every point: a vector field, in the sense you know from multivariable
        calculus. A solution is the path of a particle carried along by that field, and a{" "}
        <strong>phase portrait</strong> is a sketch of enough of those paths to see the pattern. Time is not an axis
        any more; it is the direction of travel.
      </p>

      <h2>Why eigenvectors appear</h2>
      <p>
        Try the guess that worked in chapter 8, an exponential, but now with a direction attached:{" "}
        {m`\mathbf{x} = e^{\lambda t}\mathbf{v}`}. Differentiating gives {m`\lambda e^{\lambda t}\mathbf{v}`}; the
        right side is {m`e^{\lambda t}A\mathbf{v}`}. They agree exactly when
      </p>
      {dm`A\mathbf{v} = \lambda\mathbf{v}.`}
      <p>
        So {m`\mathbf{v}`} must be an eigenvector and {m`\lambda`} its eigenvalue. Geometrically, on the line through
        an eigenvector the velocity points along the line, so a particle that starts there stays there, sliding
        outward if {m`\lambda > 0`} and inward if {m`\lambda < 0`}. Those lines are the skeleton of the portrait. (If
        eigenvectors are rusty, the{" "}
        <a href="https://shoemakerc.github.io/matrix-lab/#/learn/eigen">eigenvectors chapter of Matrix Lab</a> is the
        place to brush up.)
      </p>

      <MatrixFigure />

      <p>
        Complex eigenvalues {m`\alpha \pm \beta i`} have no real eigenvectors, so there are no straight-line
        solutions and nothing to stop the paths turning. They spiral, inward if {m`\alpha < 0`} and outward if{" "}
        {m`\alpha > 0`}, and close up into loops when {m`\alpha = 0`}.
      </p>

      <h2>One map for all of them</h2>
      <p>
        The eigenvalues are the roots of {m`\lambda^2 - T\lambda + D = 0`}, where {m`T = a + d`} is the trace and{" "}
        {m`D = ad - bc`} the determinant. So those two numbers alone decide the type:
      </p>
      <ul>
        <li>{m`D < 0`}: real eigenvalues of opposite sign, a saddle.</li>
        <li>
          {m`D > 0`} and {m`T^2 > 4D`}: real eigenvalues of the same sign as {m`T`}, a sink or a source.
        </li>
        <li>
          {m`D > 0`} and {m`T^2 < 4D`}: complex eigenvalues with real part {m`T/2`}, a spiral, or a centre if{" "}
          {m`T = 0`}.
        </li>
      </ul>

      <TraceDetFigure />

      <h2>Chapter 8, again</h2>
      <p>
        Any second-order equation is a system in disguise. For the spring {m`x'' + cx' + kx = 0`}, name the velocity{" "}
        {m`v = x'`}. Then
      </p>
      {dm`\begin{pmatrix} x \\ v \end{pmatrix}' = \begin{pmatrix} 0 & 1 \\ -k & -c \end{pmatrix}\begin{pmatrix} x \\ v \end{pmatrix},`}
      <p>
        with trace {m`-c`} and determinant {m`k`}. Its eigenvalues satisfy {m`\lambda^2 + c\lambda + k = 0`}, the
        characteristic equation you already solved. The matrix on the right of the figure above has exactly this
        form, so a damped spring lives in the top-left quadrant of the map: underdamped above the parabola (a spiral
        sink), overdamped below it (a nodal sink), critically damped on it. This is also how every numerical solver
        handles a higher-order equation: it rewrites it as a first-order system and steps that.
      </p>
    </>
  );
}

export const systemsQuiz: Question[] = [
  {
    ask: <>A matrix has eigenvalues {m`-1`} and {m`3`}. The origin is a</>,
    options: ["sink", "source", "saddle", "centre"],
    answer: 2,
    why: (
      <>
        One of each sign. Solutions approach along the eigenvector for {m`-1`} and leave along the one for 3, and
        since nearly every starting point has some component in the growing direction, nearly every solution leaves.
      </>
    ),
  },
  {
    ask: <>The eigenvalues are {m`-2 \pm 5i`}. Solutions</>,
    options: ["spiral in to the origin", "spiral out from the origin", "circle the origin in closed loops", "approach the origin along straight lines"],
    answer: 0,
    why: (
      <>
        Imaginary part: rotation, at angular frequency 5. Real part {m`-2`}: the radius shrinks like {m`e^{-2t}`}.
      </>
    ),
  },
  {
    ask: <>A matrix has trace {m`-3`} and determinant {m`2`}. The origin is a</>,
    options: ["saddle", "spiral sink", "sink with two real eigenvalues", "centre"],
    answer: 2,
    why: (
      <>
        {m`\lambda^2 + 3\lambda + 2 = (\lambda + 1)(\lambda + 2)`}, so the eigenvalues are {m`-1`} and {m`-2`}. Or
        from the map: {m`D > 0`}, {m`T < 0`}, and {m`T^2 = 9 > 4D = 8`} puts it just below the parabola.
      </>
    ),
  },
];
