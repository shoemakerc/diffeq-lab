import { useMemo, useState } from "react";
import { SpringMass } from "../components/gadgets";
import { Curve, Dot, Fn, Plot, VLine } from "../components/Plot";
import { dm, m, Tex } from "../components/tex";
import { Figure, type Question, Recap, Slider, Steps } from "../components/ui";
import { usePlayer } from "../lib/anim";
import { type V2, fmt } from "../lib/num";
import { solve } from "../lib/ode";

const r = String.raw;
/** Natural frequency of the spring in the figures: k = 4, m = 1. */
const W0 = 2;
const K = W0 * W0;
const END = 40;
const DAMPINGS = [0.2, 0.5, 1, 2];

const amplitude = (w: number, c: number) => K / Math.hypot(K - w * w, c * w);
const lagOf = (w: number, c: number) => Math.atan2(c * w, K - w * w);

function DrivenFigures() {
  const [w, setW] = useState(1.2);
  const [c, setC] = useState(0.3);
  const player = usePlayer(END, 2);

  // The far end of the spring is shaken: x″ + cx′ + k x = k cos ωt, starting at rest.
  const rows = useMemo(() => solve((t, [x, v]) => [v, K * Math.cos(w * t) - c * v - K * x], [0, 0], END, 0.02), [w, c]);
  const pts = useMemo(() => rows.map((row): V2 => [row[0], row[1]]), [rows]);
  const peak = Math.max(...rows.map((row) => Math.abs(row[1])));
  const range = [2, 4, 8, 16, 32].find((v) => v >= peak * 1.08) ?? 64;
  const now = rows[Math.min(rows.length - 1, Math.round(player.t / 0.02))][1];

  const A = amplitude(w, c);
  const lag = lagOf(w, c);
  const onResonance = Math.abs(w - W0) < 0.005;
  const verdict =
    c === 0
      ? onResonance
        ? "Resonance with nothing to stop it. Every push arrives in step with the motion, and the amplitude grows in proportion to t, for ever."
        : `With no damping the mass's own oscillation never dies, so two frequencies are present at once and they beat: the motion swells and fades every ${fmt((2 * Math.PI) / Math.abs(w - W0), 1)} time units.`
      : `Once the start-up transient has died, the mass moves at the driving frequency with ${fmt(A)} times the shaker's amplitude, ${fmt((lag * 180) / Math.PI, 0)}° behind it.`;

  return (
    <>
      <Figure
        title="Shake the far end of the spring"
        caption="The teal block is the shaker, moving one unit each way. The red block is the mass, which starts at rest. The spring's natural frequency is 2."
      >
        <div className="controls">
          <Slider label={<>driving frequency {m`\omega`}</>} name="Driving frequency" value={w} min={0.2} max={4} step={0.01} onChange={setW} />
          <Slider label="damping c" value={c} min={0} max={1.5} step={0.01} onChange={setC} />
        </div>
        <SpringMass x={now / range} wall={Math.cos(w * player.t) / range} label={`A mass on a spring driven at frequency ${fmt(w)}; displacement now ${fmt(now)}`} />
        <div className="controls">
          <button type="button" className="primary" onClick={player.restart}>
            Start from rest
          </button>
          <button type="button" onClick={player.playing ? player.pause : player.play} disabled={!player.playing && player.t === 0}>
            {player.playing ? "Pause" : "Resume"}
          </button>
          <span className="controls-note">t = {player.t.toFixed(1)}</span>
        </div>
        <Plot x={[0, END]} y={[-range, range]} ratio={0.36} xLabel="t" yLabel="x" onPick={([t]) => player.seek(t)} label={`Displacement of the mass over time when driven at frequency ${fmt(w)} with damping ${fmt(c)}`}>
          <Fn f={(t) => Math.cos(w * t)} tone="2" weight="thin" n={600} />
          {c > 0 && <Fn f={(t) => A * Math.cos(w * t - lag)} tone="soft" dashed n={600} />}
          <Curve pts={pts} tone="1" weight="bold" />
          <VLine x={player.t} tone="ink" weight="thin" />
          <Dot at={[player.t, now]} tone="1" />
        </Plot>
        <ul className="legend">
          <li className="ink-1">
            <i /> the mass
          </li>
          <li className="ink-2">
            <i /> the shaker
          </li>
          {c > 0 && (
            <li>
              <i className="dashed" /> steady state
            </li>
          )}
        </ul>
        <p className="verdict" aria-live="polite">
          {verdict}
        </p>
      </Figure>

      <h2>The response curve</h2>
      <p>
        Substituting {m`x_p = A\cos(\omega t - \delta)`} into {m`x'' + cx' + \omega_0^2x = \omega_0^2\cos\omega t`}{" "}
        and matching coefficients gives the steady-state amplitude and phase lag as functions of the driving
        frequency:
      </p>
      {dm`A(\omega) = \frac{\omega_0^2}{\sqrt{(\omega_0^2 - \omega^2)^2 + c^2\omega^2}}, \qquad \tan\delta = \frac{c\,\omega}{\omega_0^2 - \omega^2}.`}
      <Figure
        title="Amplitude and lag against driving frequency: click or drag to tune"
        caption="The bold curve is for your damping; the faint ones are c = 0.2, 0.5, 1 and 2. The dot is the frequency chosen above, and moving it here moves it there."
      >
        <div className="duo">
          <div>
            <p className="plot-cap">amplitude, as a multiple of the shaker&rsquo;s</p>
            <Plot x={[0, 4]} y={[0, 6]} ratio={0.72} xLabel="ω" yLabel="A" onPick={([x]) => setW(Math.max(0.2, Math.round(x * 100) / 100))} label="Steady-state amplitude against driving frequency">
              <VLine x={W0} tone="4" dashed label="natural frequency" />
              {DAMPINGS.map((d) => (
                <Fn key={d} f={(x) => amplitude(x, d)} tone="soft" weight="thin" />
              ))}
              <Fn f={(x) => amplitude(x, c)} tone="1" weight="bold" n={500} />
              <Dot at={[w, Math.min(A, 6.4)]} tone="1" r={5.5} />
            </Plot>
          </div>
          <div>
            <p className="plot-cap">phase lag, in degrees</p>
            <Plot x={[0, 4]} y={[0, 180]} ratio={0.72} xLabel="ω" yLabel="δ" yTicks={[0, 45, 90, 135, 180]} onPick={([x]) => setW(Math.max(0.2, Math.round(x * 100) / 100))} label="Phase lag against driving frequency">
              <VLine x={W0} tone="4" dashed />
              {DAMPINGS.map((d) => (
                <Fn key={d} f={(x) => (lagOf(x, d) * 180) / Math.PI} tone="soft" weight="thin" />
              ))}
              <Fn f={(x) => (lagOf(x, c) * 180) / Math.PI} tone="1" weight="bold" n={500} />
              <Dot at={[w, (lag * 180) / Math.PI]} tone="1" r={5.5} />
            </Plot>
          </div>
        </div>
      </Figure>
    </>
  );
}

export function Forcing() {
  return (
    <>
      <Recap>
        <p>
          For {m`ay'' + by' + cy = g(t)`}, the general solution is one particular solution plus the general solution
          of the homogeneous equation: {m`y = y_p + y_h`}. To find {m`y_p`}, guess something shaped like {m`g`} with
          unknown coefficients and solve for them. If the guess already solves the homogeneous equation, multiply it
          by {m`t`}; that is <strong>resonance</strong>.
        </p>
      </Recap>

      <p>
        Chapter 8 dealt with an oscillator left alone. Now push it. The equation gains a right-hand side,{" "}
        {m`ay'' + by' + cy = g(t)`}, and the argument from chapter 5 goes through word for word: the difference of
        any two solutions solves the homogeneous equation, so
      </p>
      {dm`y = \underbrace{y_p}_{\text{any one solution}} + \underbrace{C_1y_1 + C_2y_2}_{\text{chapter 8}}.`}
      <p>
        All the new work is in finding a single {m`y_p`}. When {m`g`} is a polynomial, an exponential, a sine or
        cosine, or a product of those, there is a shortcut, because differentiating such functions only ever
        produces more functions of the same kind.
      </p>

      <h2>Undetermined coefficients</h2>
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>If g(t) is</th>
              <th>guess</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>a polynomial of degree {m`n`}</td>
              <td>a general polynomial of degree {m`n`}</td>
            </tr>
            <tr>
              <td>{m`e^{kt}`}</td>
              <td>{m`Ae^{kt}`}</td>
            </tr>
            <tr>
              <td>{m`\cos\omega t`} or {m`\sin\omega t`}</td>
              <td>{m`A\cos\omega t + B\sin\omega t`} (always both)</td>
            </tr>
            <tr>
              <td>a sum of these</td>
              <td>the sum of the guesses</td>
            </tr>
            <tr>
              <td>something that solves the homogeneous equation</td>
              <td>the usual guess times {m`t`} (or {m`t^2`}, for a repeated root)</td>
            </tr>
          </tbody>
        </table>
      </div>

      <Steps
        title={<>Worked example: <span className="keep-case"><Tex src={r`y'' + 3y' + 2y = 10\cos t`} /></span></>}
        steps={[
          { head: "Solve the homogeneous equation.", body: <>{dm`r^2 + 3r + 2 = (r + 1)(r + 2) = 0 \quad\Longrightarrow\quad y_h = C_1e^{-t} + C_2e^{-2t}`}</> },
          { head: "Guess a particular solution shaped like the forcing.", body: <>{dm`y_p = A\cos t + B\sin t`}<p>Neither term solves the homogeneous equation, so no factor of {m`t`} is needed.</p></> },
          { head: "Substitute and collect cosines and sines.", body: <>{dm`y_p'' + 3y_p' + 2y_p = (A + 3B)\cos t + (B - 3A)\sin t`}</> },
          { head: "Match coefficients with the right-hand side.", body: <>{dm`A + 3B = 10, \quad B - 3A = 0 \quad\Longrightarrow\quad A = 1,\ B = 3`}</> },
          { head: "Add the two parts.", body: <>{dm`y = \cos t + 3\sin t + C_1e^{-t} + C_2e^{-2t}`}<p>The exponentials are the transient. After a few time units only {m`\cos t + 3\sin t`} is left, whatever the initial conditions were.</p></> },
        ]}
      />

      <h2>A driven oscillator</h2>
      <p>
        Take the spring from chapter 8 and, instead of fixing its far end to a wall, shake that end back and forth as{" "}
        {m`\cos\omega t`}. The mass now obeys {m`x'' + cx' + \omega_0^2x = \omega_0^2\cos\omega t`}, where{" "}
        {m`\omega_0 = \sqrt{k/m}`} is the <strong>natural frequency</strong>, the rate at which it would oscillate if
        left alone. There are two frequencies in the problem, yours and its own, and everything depends on how they
        compare.
      </p>

      <DrivenFigures />

      <p>Three regimes are worth finding in those figures.</p>
      <ul>
        <li>
          <strong>Slow driving</strong> ({m`\omega \ll \omega_0`}). The mass simply follows the shaker: amplitude
          near 1, almost no lag. The spring acts like a rigid rod.
        </li>
        <li>
          <strong>Driving near the natural frequency.</strong> Each push lands as the mass is already moving that
          way, and the amplitude is limited only by damping: at {m`\omega = \omega_0`} it is {m`\omega_0/c`}, and the
          lag is exactly a quarter cycle. Set {m`c = 0`} and {m`\omega = 2`} to see the limit, where the usual guess
          fails and the solution is {m`t\sin 2t`}.
        </li>
        <li>
          <strong>Fast driving</strong> ({m`\omega \gg \omega_0`}). The mass can&rsquo;t keep up. It barely moves,
          and what motion there is runs opposite to the shaker. This is how a car&rsquo;s suspension keeps a
          washboard road out of the cabin.
        </li>
      </ul>
      <p>
        Compare this with the cooling house of chapter 5, whose response to a periodic input was always smaller and
        later. A second-order system can answer <em>bigger</em>, because it has a frequency of its own to be
        matched. That is what tuning a radio does, and why a washing machine shudders at one particular speed on its
        way up to the spin cycle.
      </p>
    </>
  );
}

export const forcingQuiz: Question[] = [
  {
    ask: <>What is the right guess for a particular solution of {m`y'' + y' - 2y = e^{3t}`}?</>,
    options: [m`Ae^{3t}`, m`Ate^{3t}`, m`Ae^{t} + Be^{-2t}`, m`A\cos 3t + B\sin 3t`],
    answer: 0,
    why: (
      <>
        The characteristic roots are 1 and {m`-2`}. Since 3 is not one of them, the plain guess works: substituting
        gives {m`(9 + 3 - 2)A = 1`}, so {m`A = \tfrac{1}{10}`}.
      </>
    ),
  },
  {
    ask: <>And for {m`y'' + 4y = \cos 2t`}?</>,
    options: [m`A\cos 2t`, m`A\cos 2t + B\sin 2t`, m`t\,(A\cos 2t + B\sin 2t)`, m`Ae^{2t}`],
    answer: 2,
    why: (
      <>
        {m`\cos 2t`} already solves {m`y'' + 4y = 0`}, so the ordinary guess would give zero on the left. The extra
        factor of {m`t`} is the signature of resonance: the answer is {m`\tfrac14t\sin 2t`}, which grows.
      </>
    ),
  },
  {
    ask: "A lightly damped oscillator is driven far above its natural frequency. In the steady state it moves with",
    options: [
      "large amplitude, in step with the driving",
      "small amplitude, nearly opposite to the driving",
      "large amplitude, a quarter cycle behind",
      "the same amplitude as the driving, in step",
    ],
    answer: 1,
    why: (
      <>
        For large {m`\omega`}, {m`A \approx \omega_0^2/\omega^2`}, which is small, and the lag approaches 180°. The
        quarter-cycle lag with large amplitude happens at the natural frequency.
      </>
    ),
  },
];
