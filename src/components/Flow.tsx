import { useMemo } from "react";
import type { V2 } from "../lib/num";
import { type Field, orbit } from "../lib/ode";
import { Arrow, Curve, type Tone } from "./Plot";

interface FlowProps {
  F: Field;
  /** Where the trajectories start. Each is followed forwards and backwards. */
  seeds: V2[];
  x: V2;
  y: V2;
  /** How long to follow each one, each way. */
  time?: number;
  tone?: Tone;
  /** The values F depends on, so the curves are only recomputed when they change. */
  deps: unknown[];
}

/** A family of trajectories of a system in the plane, with an arrowhead on each to show which way time runs. */
export function Flow({ F, seeds, x, y, time = 12, tone = "soft", deps }: FlowProps) {
  const paths = useMemo(
    () => seeds.map((p) => [...orbit(F, p, x, y, time, -0.02).reverse(), ...orbit(F, p, x, y, time, 0.02).slice(1)]),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    deps,
  );
  return (
    <>
      {paths.map((pts, i) => (
        <Curve key={i} pts={pts} tone={tone} weight="thin" />
      ))}
      {seeds.map((p, i) => (
        <Arrow key={i} at={p} dir={F(p)} tone={tone} size={7} />
      ))}
    </>
  );
}

/** n points evenly spaced on a circle about the origin. */
export function ring(radius: number, n: number, turn = 0.2): V2[] {
  return Array.from({ length: n }, (_, i): V2 => {
    const a = turn + (2 * Math.PI * i) / n;
    return [radius * Math.cos(a), radius * Math.sin(a)];
  });
}
