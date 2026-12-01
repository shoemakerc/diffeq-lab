import { useState } from "react";
import { SpringMass } from "../components/gadgets";
import { Band, Dot, Fn, Handle, Label, Plot, VLine } from "../components/Plot";
import { dm, m, Tex } from "../components/tex";
import { Chips, Figure, type Question, Recap, Slider, Steps } from "../components/ui";
import { usePlayer } from "../lib/anim";
import { type V2, fmt, tx } from "../lib/num";
import { type Roots, generalTex, homogeneous, roots, term } from "../lib/second";

const r = String.raw;

function describe(rt: Roots): string {
  if (rt.kind === "complex") return `r = ${tx(rt.re)} \\pm ${tx(rt.im)}i`;
  if (rt.kind === "repeated") return `r = ${tx(rt.r)} \\text{ (twice)}`;
  return `r = ${tx(rt.r1)},\\ ${tx(rt.r2)}`;
}

function SpringFigure() {
  const [c, setC] = useState(0.6);
  const [k, setK] = useState(6);
  const player = usePlayer(10);
  const rt = roots(c, k);
  const x = homogeneous(rt);
  const critical = 2 * Math.sqrt(k);
  const regime =
    c === 0
      ? "No damping: it oscillates forever at angular frequency √k."
      : rt.kind === "complex"
        ? `Underdamped: it oscillates inside an envelope that decays like e^(−${fmt(c / 2)}t).`
        : rt.kind === "repeated"
          ? "Critically damped: the fastest return to rest without overshooting."
          : "Overdamped: no oscillation, and more damping now makes the return slower, not faster.";

  return (
    <Figure
      title="A mass on a spring: pull it one unit and let go"
      caption={<>The block follows the red curve. Critical damping for this spring is at c = 2√k = {fmt(critical)}; try values on either side of it.</>}
    >
      <div className="controls">
        <Slider label="damping c" value={c} min={0} max={8} step={0.05} onChange={setC} />
        <Slider label="stiffness k" value={k} min={1} max={16} step={0.25} onChange={setK} />
      </div>
      <SpringMass x={x(player.t)} label={`A mass on a spring, displaced by ${fmt(x(player.t))}`} />
      <div className="controls">
        <button type="button" className="primary" onClick={player.restart}>
          Release
        </button>
        <button type="button" onClick={player.playing ? player.pause : player.play} disabled={!player.playing && player.t === 0}>
          {player.playing ? "Pause" : "Resume"}
        </button>
        <span className="controls-note">t = {player.t.toFixed(1)}</span>
      </div>
      <div className="beside">
        <Plot x={[0, 10]} y={[-1.25, 1.25]} ratio={0.5} xLabel="t" yLabel="x" onPick={([t]) => player.seek(t)} label={`Displacement over time with damping ${fmt(c)} and stiffness ${fmt(k)}`}>
          {rt.kind === "complex" && c > 0 && (
            <>
              <Fn f={(t) => Math.exp((-c / 2) * t)} tone="soft" dashed />
              <Fn f={(t) => -Math.exp((-c / 2) * t)} tone="soft" dashed />
            </>
          )}
          <Fn f={x} tone="1" weight="bold" n={500} />
          <VLine x={player.t} tone="ink" weight="thin" />
          <Dot at={[player.t, x(player.t)]} tone="1" />
        </Plot>
        <div className="side">
          <p className="readout" aria-live="polite">
            <Tex src={`x''${term(c, "x'")}${term(k, "x")} = 0`} />
            <br />
            <Tex src={describe(rt)} />
          </p>
          <p className="note">{regime}</p>
        </div>
      </div>
    </Figure>
  );
}

type Pair = { kind: "real"; r1: number; r2: number } | { kind: "complex"; re: number; im: number };

const PRESETS: { id: string; label: string; pair: Pair }[] = [
  { id: "under", label: "Decaying oscillation", pair: { kind: "complex", re: -0.5, im: 3 } },
  { id: "over", label: "Two decays", pair: { kind: "real", r1: -2.5, r2: -0.5 } },
  { id: "crit", label: "Repeated root", pair: { kind: "real", r1: -1, r2: -1 } },
  { id: "pure", label: "Pure oscillation", pair: { kind: "complex", re: 0, im: 2 } },
  { id: "grow", label: "Growing oscillation", pair: { kind: "complex", re: 0.25, im: 3 } },
  { id: "saddle", label: "One root positive", pair: { kind: "real", r1: -1.5, r2: 0.5 } },
];

function RootsFigure() {
  const [pair, setPair] = useState<Pair>(PRESETS[0].pair);
  const [preset, setPreset] = useState<string | null>("under");

  // Two handles, always: the two roots. A conjugate pair moves together.
  const at: [V2, V2] = pair.kind === "real" ? [[pair.r1, 0], [pair.r2, 0]] : [[pair.re, pair.im], [pair.re, -pair.im]];
  const drag = (which: 0 | 1) => ([x, y]: V2) => {
    setPreset(null);
    const up = which === 0 ? y : -y;
    if (pair.kind === "complex") setPair(y === 0 ? { kind: "real", r1: x, r2: x } : { kind: "complex", re: x, im: up });
    else if (pair.r1 === pair.r2 && y !== 0) setPair({ kind: "complex", re: x, im: up });
    else setPair(which === 0 ? { ...pair, r1: x } : { ...pair, r2: x });
  };

  const b = pair.kind === "real" ? -(pair.r1 + pair.r2) : -2 * pair.re;
  const c = pair.kind === "real" ? pair.r1 * pair.r2 : pair.re ** 2 + pair.im ** 2;
  const rt: Roots =
    pair.kind === "complex"
      ? { kind: "complex", re: pair.re, im: Math.abs(pair.im) }
      : pair.r1 === pair.r2
        ? { kind: "repeated", r: pair.r1 }
        : { kind: "real", r1: Math.min(pair.r1, pair.r2), r2: Math.max(pair.r1, pair.r2) };
  const y = homogeneous(rt);
  const biggest = rt.kind === "complex" ? rt.re : rt.kind === "repeated" ? rt.r : rt.r2;
  const verdict =
    rt.kind === "complex"
      ? `${biggest < 0 ? "A decaying oscillation" : biggest > 0 ? "A growing oscillation" : "A steady oscillation that never dies"}, with period 2π/${fmt(rt.im)} = ${fmt((2 * Math.PI) / rt.im)}. The real part sets the envelope; the imaginary part sets the frequency.`
      : biggest < 0
        ? `Decay with no oscillation. ${rt.kind === "real" ? `The root nearer zero, ${fmt(rt.r2)}, is the slow one and sets how long it takes.` : "A repeated root is the boundary between oscillating and not."}`
        : biggest > 0
          ? "Growth. One root in the right half-plane is enough: its exponential eventually swamps everything else."
          : "A root at zero: part of the solution neither grows nor decays.";

  return (
    <Figure
      title="Drag the roots of the characteristic equation"
      caption="Left: the two roots in the complex plane. Right: the solution that starts at 1 with zero slope. Slide two real roots together and you can lift them off the axis as a conjugate pair."
    >
      <Chips
        label="Examples"
        value={preset}
        onChange={(id) => {
          setPreset(id);
          setPair(PRESETS.find((p) => p.id === id)!.pair);
        }}
        options={PRESETS.map((p) => ({ value: p.id, label: p.label }))}
      />
      <div className="duo">
        <div>
          <p className="plot-cap">roots r (real part across, imaginary part up)</p>
          <Plot x={[-3, 1.5]} y={[-4, 4]} ratio={0.8} xLabel="Re" yLabel="Im" label="The two characteristic roots in the complex plane">
            <Band x1={0} tone="2" />
            <Label at={[-2.85, -3.6]} tone="2">
              decays
            </Label>
            <Label at={[0.15, -3.6]} tone="1">
              grows
            </Label>
            <Handle at={at[0]} onDrag={drag(0)} snap={0.25} name="First root" />
            <Handle at={at[1]} onDrag={drag(1)} snap={0.25} name="Second root" />
          </Plot>
        </div>
        <div>
          <p className="plot-cap">solution with y(0) = 1, y′(0) = 0</p>
          <Plot x={[0, 8]} y={[-3, 3]} ratio={0.8} xLabel="t" yLabel="y" label="The solution for these roots">
            {rt.kind === "complex" && (
              <>
                <Fn f={(t) => Math.exp(rt.re * t) * Math.hypot(1, rt.re / rt.im)} tone="soft" dashed />
                <Fn f={(t) => -Math.exp(rt.re * t) * Math.hypot(1, rt.re / rt.im)} tone="soft" dashed />
              </>
            )}
            <Fn f={y} tone="1" weight="bold" n={500} />
          </Plot>
        </div>
      </div>
      <p className="readout" aria-live="polite">
        <Tex src={`y''${term(b, "y'")}${term(c, "y")} = 0`} />
        {"  "}
        <span className="controls-note">has</span>
        {"  "}
        <Tex src={describe(rt)} />
        <br />
        <strong>
          <Tex src={generalTex(rt)} />
        </strong>
      </p>
      <p className="verdict">{verdict}</p>
    </Figure>
  );
}

export function SecondOrder() {
  return (
    <>
      <Recap>
        <p>
          For {m`ay'' + by' + cy = 0`} with constant coefficients, try {m`y = e^{rt}`}. It works exactly when {m`r`}{" "}
          is a root of the <strong>characteristic equation</strong> {m`ar^2 + br + c = 0`}, and the kind of roots
          decides the kind of solution:
        </p>
        {dm`\begin{array}{ll} r_1 \neq r_2 \text{ real:} & y = C_1e^{r_1t} + C_2e^{r_2t} \\[2pt] r \text{ repeated:} & y = (C_1 + C_2t)\,e^{rt} \\[2pt] r = \alpha \pm \beta i\text{:} & y = e^{\alpha t}(C_1\cos\beta t + C_2\sin\beta t) \end{array}`}
      </Recap>

      <p>
        Second-order equations are where mechanics lives, because Newton&rsquo;s law has a second derivative in it.
        Hang a mass {m`m`} on a spring. The spring pulls back with force {m`-kx`}, proportional to the stretch, and
        friction resists with force {m`-cx'`}, proportional to the speed. Then {m`mx'' = -kx - cx'`}, or
      </p>
      {dm`mx'' + cx' + kx = 0.`}
      <p>
        The same equation, with different letters, governs a circuit with an inductor, resistor and capacitor, a car
        on its suspension, and a building in a mild earthquake. Take {m`m = 1`} and feel how it behaves before
        solving it.
      </p>

      <SpringFigure />

      <h2>Guess an exponential</h2>
      <p>
        The equation asks for a function whose derivatives are multiples of itself, so that they can cancel. That is
        what exponentials do. Substituting {m`y = e^{rt}`} into {m`ay'' + by' + cy = 0`} gives
      </p>
      {dm`(ar^2 + br + c)\,e^{rt} = 0,`}
      <p>
        and since {m`e^{rt}`} is never zero, the bracket has to be. Calculus has turned into a quadratic. Two more
        facts finish the job. Because the equation is linear and homogeneous, any combination{" "}
        {m`C_1y_1 + C_2y_2`} of solutions is a solution (<strong>superposition</strong>). And two independent
        solutions are enough: the solutions form a two-dimensional vector space, and the two constants are what the
        two initial conditions, position and velocity, determine.
      </p>
      <ul>
        <li>
          <strong>Two real roots.</strong> Two different exponentials, and the general solution is their span.
        </li>
        <li>
          <strong>Complex roots {m`\alpha \pm \beta i`}.</strong> Euler&rsquo;s formula,{" "}
          {m`e^{i\beta t} = \cos\beta t + i\sin\beta t`}, turns {m`e^{(\alpha \pm \beta i)t}`} into{" "}
          {m`e^{\alpha t}`} times sines and cosines. The real part is a growth rate and the imaginary part is an
          angular frequency.
        </li>
        <li>
          <strong>A repeated root.</strong> There is only one exponential, and a second solution is needed. It is{" "}
          {m`te^{rt}`}, which you can think of as the limit of {m`\tfrac{e^{r_2t} - e^{r_1t}}{r_2 - r_1}`} as two
          roots merge: a derivative with respect to {m`r`}.
        </li>
      </ul>

      <RootsFigure />

      <p>
        That picture is worth learning by heart. Left half-plane means decay; right half-plane means growth; distance
        from the real axis is frequency. For the spring, increasing the damping {m`c`} drags a conjugate pair leftward
        along a circle of radius {m`\sqrt{k}`} until the two meet on the real axis (critical damping) and then split
        apart along it, one heading back toward zero. That is why overdamping is slow.
      </p>

      <Steps
        title={<>Worked example: <span className="keep-case"><Tex src={r`y'' + 4y' + 13y = 0,\quad y(0) = 1,\ y'(0) = 0`} /></span></>}
        steps={[
          { head: "Write the characteristic equation.", body: <>{dm`r^2 + 4r + 13 = 0`}</> },
          { head: "Solve it.", body: <>{dm`r = \frac{-4 \pm \sqrt{16 - 52}}{2} = -2 \pm 3i`}</> },
          { head: "Write the general solution.", body: <>{dm`y = e^{-2t}\left(C_1\cos 3t + C_2\sin 3t\right)`}</> },
          { head: "Apply the initial conditions.", body: <>{dm`y(0) = C_1 = 1, \qquad y'(0) = -2C_1 + 3C_2 = 0 \ \Longrightarrow\ C_2 = \tfrac23`}</> },
          { head: "Done.", body: <>{dm`y = e^{-2t}\left(\cos 3t + \tfrac23\sin 3t\right)`}<p>An oscillation of period {m`2\pi/3`} whose amplitude falls by a factor {m`e^{2} \approx 7.4`} every unit of time.</p></> },
        ]}
      />
    </>
  );
}

export const secondOrderQuiz: Question[] = [
  {
    ask: <>What is the general solution of {m`y'' - y' - 6y = 0`}?</>,
    options: [m`y = C_1e^{3t} + C_2e^{-2t}`, m`y = C_1e^{-3t} + C_2e^{2t}`, m`y = (C_1 + C_2t)e^{3t}`, m`y = C_1\cos 3t + C_2\sin 2t`],
    answer: 0,
    why: (
      <>
        {m`r^2 - r - 6 = (r - 3)(r + 2)`}, so the roots are 3 and {m`-2`}.
      </>
    ),
  },
  {
    ask: <>And of {m`y'' + 6y' + 9y = 0`}?</>,
    options: [m`y = C_1e^{-3t} + C_2e^{3t}`, m`y = C_1e^{-3t}`, m`y = (C_1 + C_2t)e^{-3t}`, m`y = e^{-3t}(C_1\cos t + C_2\sin t)`],
    answer: 2,
    why: (
      <>
        {m`r^2 + 6r + 9 = (r + 3)^2`}: a repeated root, so the second solution carries a factor of {m`t`}. One
        constant would not be enough to match two initial conditions.
      </>
    ),
  },
  {
    ask: <>The characteristic roots are {m`-1 \pm 4i`}. The solutions</>,
    options: [
      <>oscillate with period {m`2\pi/4`} while decaying like {m`e^{-t}`}</>,
      <>oscillate with period {m`2\pi`} while decaying like {m`e^{-4t}`}</>,
      "decay without oscillating",
      <>oscillate forever with constant amplitude</>,
    ],
    answer: 0,
    why: (
      <>
        {m`y = e^{-t}(C_1\cos 4t + C_2\sin 4t)`}. Real part: decay rate. Imaginary part: angular frequency, so the
        period is {m`2\pi/4`}.
      </>
    ),
  },
];
