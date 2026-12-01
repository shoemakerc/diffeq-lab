/** Small moving pictures: a mass on a spring, and a pendulum. */

const W = 480;
const REST = 310;
const ANCHOR = 78;
const TRAVEL = 100;

/**
 * A mass on a horizontal spring. `x` is the displacement of the mass from
 * rest and `wall` the displacement of the far end of the spring, in the same
 * units, where 1 is the travel the picture has room for.
 */
export function SpringMass({ x, wall, label }: { x: number; wall?: number; label: string }) {
  const mass = REST + Math.max(-1.35, Math.min(1.35, x)) * TRAVEL;
  const anchor = ANCHOR + Math.max(-0.7, Math.min(0.7, wall ?? 0)) * TRAVEL;
  const left = mass - 24;
  const turns = 22;
  const run = left - anchor - 14;
  let d = `M${anchor.toFixed(1)} 42L${(anchor + 7).toFixed(1)} 42`;
  for (let i = 0; i < turns; i++) d += `L${(anchor + 7 + (run * (i + 0.5)) / turns).toFixed(1)} ${i % 2 ? 53 : 31}`;
  d += `L${(left - 7).toFixed(1)} 42L${left.toFixed(1)} 42`;
  return (
    <svg className="gadget spring" viewBox={`0 0 ${W} 84`} role="img" aria-label={label}>
      <line className="g-floor" x1={8} x2={W - 8} y1={67} y2={67} />
      <line className="g-rest" x1={REST} x2={REST} y1={6} y2={78} />
      <text className="g-note" x={REST + 5} y={14}>
        rest
      </text>
      {wall !== undefined && <line className="g-rest" x1={ANCHOR} x2={ANCHOR} y1={6} y2={78} />}
      <rect className={wall === undefined ? "g-wall" : "g-wall driven"} x={anchor - 11} y={14} width={11} height={53} rx={2} />
      <path className="g-coil" d={d} />
      <rect className="g-mass" x={left} y={18} width={48} height={48} rx={4} />
    </svg>
  );
}

/** A rigid pendulum at angle θ from straight down, measured anticlockwise. */
export function Pendulum({ theta, label }: { theta: number; label: string }) {
  const L = 62;
  const bx = 80 + L * Math.sin(theta);
  const by = 80 + L * Math.cos(theta);
  return (
    <svg className="gadget pendulum" viewBox="0 0 160 160" role="img" aria-label={label}>
      <circle className="g-rest" cx={80} cy={80} r={L} fill="none" />
      <line className="g-rod" x1={80} y1={80} x2={bx.toFixed(1)} y2={by.toFixed(1)} />
      <circle className="g-pivot" cx={80} cy={80} r={3.5} />
      <circle className="g-mass" cx={bx.toFixed(1)} cy={by.toFixed(1)} r={11} />
    </svg>
  );
}
