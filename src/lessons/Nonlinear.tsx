import { useMemo, useState } from "react";
import { Flow } from "../components/Flow";
import { Pendulum } from "../components/gadgets";
import { Arrow, Curve, Dot, Fn, HLine, Handle, Plot, Segments, VLine, VecField } from "../components/Plot";
import { dm, m, Tex } from "../components/tex";
import { Check, Figure, type Question, Recap, Slider } from "../components/ui";
import { usePlayer } from "../lib/anim";
import { contour } from "../lib/contour";
import { type V2, fmt } from "../lib/num";
import { solve } from "../lib/ode";
import { classify } from "../lib/planar";

const r = String.raw;

/* ---------- Predators and prey ---------- */

const BETA = 0.5;
const DELTA = 0.25;
const CAP = 12;
const PX: V2 = [0, 10];
const PY: V2 = [0, 6];

function PredatorPrey() {
  const [alpha, setAlpha] = useState(1);
  const [gamma, setGamma] = useState(0.75);
  const [capped, setCapped] = useState(false);
  const [start, setStart] = useState<V2>([5, 1]);

  const F = ([x, y]: V2): V2 => [alpha * x * (capped ? 1 - x / CAP : 1) - BETA * x * y, DELTA * x * y - gamma * y];
  const xs = gamma / DELTA;
  const ys = (alpha / BETA) * (capped ? 1 - xs / CAP : 1);
  const J = classify([[capped ? (-alpha * xs) / CAP : 0, -BETA * xs], [DELTA * ys, 0]]);
  const rows = useMemo(
    () => solve((_, p) => F(p as V2), start, 40, 0.01),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [alpha, gamma, capped, start[0], start[1]],
  );
  const path = rows.map((row): V2 => [row[1], row[2]]);
  const seeds = [0.6, 1.4, 2.4, 3.6].map((d): V2 => [xs + d, ys]);

  return (
    <Figure
      title="Rabbits and foxes: drag the starting populations"
      caption="Left: the phase plane, foxes against rabbits. The dashed lines are the nullclines, where one population or the other is momentarily not changing; they cross at the equilibrium. Right: the same solution against time."
    >
      <div className="controls">
        <Slider label={<>rabbit birth rate {m`\alpha`}</>} name="Rabbit birth rate" value={alpha} min={0.4} max={2} step={0.05} onChange={setAlpha} />
        <Slider label={<>fox death rate {m`\gamma`}</>} name="Fox death rate" value={gamma} min={0.25} max={1.5} step={0.05} onChange={setGamma} />
        <Check checked={capped} onChange={setCapped}>
          Limit the rabbits&rsquo; food (carrying capacity {CAP})
        </Check>
      </div>
      <div className="duo">
        <div>
          <p className="plot-cap">foxes against rabbits</p>
          <Plot x={PX} y={PY} ratio={0.8} xLabel="rabbits" yLabel="foxes" label="Phase plane of the predator and prey system">
            <VecField F={F} nx={14} />
            <Flow F={F} seeds={seeds} x={PX} y={PY} time={capped ? 30 : 14} deps={[alpha, gamma, capped]} />
            <VLine x={xs} tone="4" dashed />
            {capped ? <Fn f={(x) => (alpha / BETA) * (1 - x / CAP)} tone="4" dashed /> : <HLine y={ys} tone="4" dashed />}
            <Curve pts={path} tone="1" weight="bold" />
            <Arrow at={path[40]} dir={F(path[40])} tone="1" />
            <Dot at={[xs, ys]} tone="4" r={5} />
            <Handle at={start} onDrag={([x, y]) => setStart([Math.max(0.2, x), Math.max(0.2, y)])} snap={0.1} name="Starting populations" />
          </Plot>
        </div>
        <div>
          <p className="plot-cap">both populations against time</p>
          <Plot x={[0, 40]} y={[0, 10]} ratio={0.8} xLabel="t" label="Rabbits and foxes over time">
            <Curve pts={rows.map((row): V2 => [row[0], row[1]])} tone="2" />
            <Curve pts={rows.map((row): V2 => [row[0], row[2]])} tone="3" />
          </Plot>
          <ul className="legend">
            <li className="ink-2">
              <i /> rabbits
            </li>
            <li className="ink-3">
              <i /> foxes
            </li>
          </ul>
        </div>
      </div>
      <p className="readout" aria-live="polite">
        equilibrium at ({fmt(xs)}, {fmt(ys)}), where the Jacobian has{" "}
        <strong>
          <Tex src={J.lambda} />
        </strong>
      </p>
      <p className="verdict">
        {capped ? (
          <>
            <strong>{J.kind[0].toUpperCase() + J.kind.slice(1)}.</strong> With a ceiling on the rabbits the cycles
            die away and both populations settle. The closed loops were a knife-edge case.
          </>
        ) : (
          <>
            <strong>Centre.</strong> Each orbit is a closed loop, so both populations cycle for ever, with the fox
            peak trailing the rabbit peak. Near the equilibrium the period is about{" "}
            {m`2\pi/\sqrt{\alpha\gamma}`} = {fmt((2 * Math.PI) / Math.sqrt(alpha * gamma), 1)}.
          </>
        )}
      </p>
    </Figure>
  );
}

/* ---------- The pendulum ---------- */

const TX: V2 = [-7.2, 7.2];
const TY: V2 = [-3.6, 3.6];
const PI = Math.PI;
const PEND_SEEDS: V2[] = [0.7, 1.4, 1.95, 2.5, 3.1].flatMap((w): V2[] => [[0, w], [0, -w]]).concat([[-2 * PI, 1.2], [2 * PI, 1.2]]);
const piLabel = (v: number) => {
  const k = Math.round(v / PI);
  return k === 0 ? "0" : `${k < 0 ? "−" : ""}${Math.abs(k) === 1 ? "" : Math.abs(k)}π`;
};

function PendulumFigure() {
  const [c, setC] = useState(0);
  const [start, setStart] = useState<V2>([2.4, 0]);
  const player = usePlayer(40, 1.5);
  const F = ([th, w]: V2): V2 => [w, -Math.sin(th) - c * w];
  const rows = useMemo(
    () => solve((_, [th, w]) => [w, -Math.sin(th) - c * w], start, 40, 0.01),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [c, start[0], start[1]],
  );
  const path = rows.map((row): V2 => [row[1], row[2]]);
  const now = rows[Math.min(rows.length - 1, Math.round(player.t / 0.01))];
  const separatrix = useMemo(() => contour((th, w) => (w * w) / 2 - Math.cos(th), 1, TX, TY, 120), []);
  const energy = start[1] ** 2 / 2 - Math.cos(start[0]);
  const turns = Math.round(rows.at(-1)![1] / (2 * PI)) - Math.round(start[0] / (2 * PI));
  const bottom = classify([[0, 1], [-1, -c]]);

  const verdict =
    c === 0
      ? Math.abs(energy - 1) < 0.02
        ? "Right on the separatrix: just enough energy to reach the top, where it would take for ever to arrive."
        : energy < 1
          ? "Energy below 1: not enough to reach the top, so it swings back and forth on a closed loop."
          : "Energy above 1: it goes over the top and keeps going round, never reversing."
      : `Friction drains the energy and the orbit spirals into a rest position${turns !== 0 ? `, after going over the top ${Math.abs(turns)} time${Math.abs(turns) === 1 ? "" : "s"}` : ""}.`;

  return (
    <Figure
      title="The pendulum: drag the starting angle and speed"
      caption="Angle across, angular velocity up. Filled dots are the hanging-down equilibria; hollow ones are the balanced-upright ones. The purple curve, shown when there is no friction, separates swinging from whirling."
    >
      <div className="controls">
        <Slider label="friction c" value={c} min={0} max={1} step={0.01} onChange={setC} />
        <button type="button" className="primary" onClick={player.restart}>
          Release
        </button>
        <button type="button" onClick={player.playing ? player.pause : player.play} disabled={!player.playing && player.t === 0}>
          {player.playing ? "Pause" : "Resume"}
        </button>
      </div>
      <div className="beside wide">
        <Plot x={TX} y={TY} ratio={0.62} xLabel="θ" yLabel="θ′" xTicks={[-2 * PI, -PI, 0, PI, 2 * PI]} fmtX={piLabel} label={`Phase plane of the pendulum with friction ${fmt(c)}`}>
          <VecField F={F} nx={19} />
          <Flow F={F} seeds={PEND_SEEDS} x={TX} y={TY} time={c === 0 ? 8 : 20} deps={[c]} />
          {c === 0 && <Segments segs={separatrix} tone="4" />}
          <Curve pts={path} tone="1" weight="bold" />
          {[-2 * PI, 0, 2 * PI].map((th) => (
            <Dot key={th} at={[th, 0]} tone="2" r={5} />
          ))}
          {[-PI, PI].map((th) => (
            <Dot key={th} at={[th, 0]} tone="4" hollow r={5} />
          ))}
          <Dot at={[now[1], now[2]]} tone="ink" r={4} />
          <Handle
            at={start}
            onDrag={(p) => {
              player.pause();
              player.seek(0);
              setStart(p);
            }}
            snap={0.05}
            name="Starting angle and angular velocity"
          />
        </Plot>
        <div className="side">
          <Pendulum theta={now[1]} label={`A pendulum at ${fmt((now[1] * 180) / PI, 0)} degrees from straight down`} />
          <p className="readout" aria-live="polite">
            start: θ = {fmt(start[0])}, θ′ = {fmt(start[1])}
            <br />
            energy <Tex src={r`\tfrac12\theta'^2 - \cos\theta`} /> = <strong>{fmt(energy)}</strong>
            <br />
            hanging down: {bottom.kind}
            <br />
            upright: saddle
          </p>
        </div>
      </div>
      <p className="verdict" aria-live="polite">
        {verdict}
      </p>
    </Figure>
  );
}

export function Nonlinear() {
  return (
    <>
      <Recap>
        <p>
          For {m`x' = f(x, y)`}, {m`y' = g(x, y)`} there is usually no formula, but there is a routine. Find the
          equilibria, where {m`f = g = 0`}. At each one, compute the <strong>Jacobian</strong>
        </p>
        {dm`J = \begin{pmatrix} f_x & f_y \\ g_x & g_y \end{pmatrix}`}
        <p>
          and classify it as in chapter 10. Close to that equilibrium the nonlinear system looks like the linear
          system {m`\mathbf{u}' = J\mathbf{u}`}, provided no eigenvalue has zero real part.
        </p>
      </Recap>

      <p>
        Chapter 10 solved linear systems completely. Nonlinear ones can&rsquo;t be solved that way, and the
        attitude changes: you stop asking for the solution and ask for the shape of all solutions. The phase
        portrait is assembled from local pieces.
      </p>
      <ul>
        <li>
          <strong>Nullclines.</strong> On the curve {m`f = 0`} motion is vertical; on {m`g = 0`} it is horizontal.
          They carve the plane into regions where the direction of motion (up-left, down-right, and so on) is
          fixed.
        </li>
        <li>
          <strong>Equilibria.</strong> Where the two kinds of nullcline cross, nothing moves.
        </li>
        <li>
          <strong>Linearization.</strong> Near an equilibrium {m`(x^*, y^*)`}, the tangent-plane approximations of{" "}
          {m`f`} and {m`g`} give {m`\mathbf{u}' \approx J\mathbf{u}`} for the displacement{" "}
          {m`\mathbf{u} = (x - x^*,\ y - y^*)`}. This is the {m`f'(y^*)`} test of chapter 7 in two dimensions, with
          the derivative promoted to a matrix of partial derivatives.
        </li>
      </ul>

      <h2>Predators and prey</h2>
      <p>
        The Lotka&ndash;Volterra model has rabbits {m`x`} that breed at rate {m`\alpha`} and are eaten in proportion
        to how often they meet foxes {m`y`}, who die off at rate {m`\gamma`} unless fed:
      </p>
      {dm`x' = \alpha x - \beta xy, \qquad y' = \delta xy - \gamma y.`}
      <p>
        Setting both to zero gives two equilibria: the origin, and coexistence at{" "}
        {m`(\gamma/\delta,\ \alpha/\beta)`}. At the coexistence point the Jacobian is{" "}
        {m`\begin{pmatrix} 0 & -\beta x^* \\ \delta y^* & 0 \end{pmatrix}`}, with trace zero and positive determinant,
        so its eigenvalues are {m`\pm i\sqrt{\alpha\gamma}`}.
      </p>

      <PredatorPrey />

      <p>
        Notice that the equilibrium fox population is {m`\alpha/\beta`}, which doesn&rsquo;t involve the foxes&rsquo;
        own death rate at all. Raise {m`\gamma`} and it is the <em>rabbits</em> whose numbers go up.
      </p>
      <p>
        A caution comes with this example. Purely imaginary eigenvalues are the one case where linearization
        can&rsquo;t be trusted, because the neglected nonlinear terms, however small, might tip a centre into a slow
        spiral either way. Here the loops really are closed, and the reason is the idea from chapter 6: the quantity{" "}
        {m`V = \delta x - \gamma\ln x + \beta y - \alpha\ln y`} is constant along solutions, so orbits are level
        curves of {m`V`}. Tick the box in the figure to add a carrying capacity for the rabbits, and the conserved
        quantity is gone; the centre becomes a spiral sink.
      </p>

      <h2>The pendulum</h2>
      <p>
        A pendulum at angle {m`\theta`} from the vertical obeys {m`\theta'' + c\,\theta' + \sin\theta = 0`} in
        suitable units. As a system, with {m`\omega = \theta'`}:
      </p>
      {dm`\theta' = \omega, \qquad \omega' = -\sin\theta - c\,\omega, \qquad J = \begin{pmatrix} 0 & 1 \\ -\cos\theta & -c \end{pmatrix}.`}
      <p>
        Equilibria are at {m`\omega = 0`}, {m`\sin\theta = 0`}. Hanging straight down ({m`\theta = 0`}),{" "}
        {m`\cos\theta = 1`} and the Jacobian is the damped spring of chapter 8. Balanced upright ({m`\theta = \pi`}),{" "}
        {m`\cos\theta = -1`}, the determinant is {m`-1`}, and it is a saddle whatever the friction.
      </p>

      <PendulumFigure />

      <p>
        Without friction the energy {m`E = \tfrac12\omega^2 - \cos\theta`} is conserved and the orbits are its level
        curves. The level {m`E = 1`} is the <strong>separatrix</strong>, made of the paths that leave one upright
        position and arrive at the next. Inside it the pendulum swings; outside it whirls. With friction, energy only
        decreases, every orbit crosses the old level curves inward, and the question becomes which resting position
        it ends up in.
      </p>
      <p>
        When a physics course says &ldquo;for small angles, {m`\sin\theta \approx \theta`}&rdquo; and writes down{" "}
        {m`\theta'' + \theta = 0`}, it is linearizing at the bottom equilibrium. The phase portrait shows how far
        that approximation is good: near the origin the loops are nearly the ellipses of a linear centre, and they
        distort as you approach the separatrix.
      </p>
    </>
  );
}

export const nonlinearQuiz: Question[] = [
  {
    ask: <>Where are the equilibria of {m`x' = x - xy`}, {m`y' = xy - y`}?</>,
    options: [<>{m`(0, 0)`} only</>, <>{m`(0, 0)`} and {m`(1, 1)`}</>, <>{m`(1, 0)`} and {m`(0, 1)`}</>, <>everywhere on the line {m`y = x`}</>],
    answer: 1,
    why: (
      <>
        {m`x(1 - y) = 0`} and {m`y(x - 1) = 0`} must both hold. If {m`x = 0`} the second forces {m`y = 0`}; if{" "}
        {m`y = 1`} the second forces {m`x = 1`}.
      </>
    ),
  },
  {
    ask: "At an equilibrium the Jacobian has eigenvalues 2 and −1. Near that point the system behaves like",
    options: ["a stable node", "a saddle, so the equilibrium is unstable", "a centre", "nothing can be said"],
    answer: 1,
    why: <>Real eigenvalues of opposite sign: a saddle. Neither has zero real part, so the linearization is reliable.</>,
  },
  {
    ask: <>At an equilibrium the Jacobian has eigenvalues {m`\pm 3i`}. The nonlinear system near that point</>,
    options: [
      "certainly has closed orbits",
      "certainly spirals inward",
      "might be a centre or a spiral; linearization alone can't say",
      "has no solutions",
    ],
    answer: 2,
    why: (
      <>
        Zero real part is the borderline case. The terms the linearization throws away can push it either way, so
        you need something more, such as a conserved quantity, to settle it.
      </>
    ),
  },
];
