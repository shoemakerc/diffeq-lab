import { type KeyboardEvent, type PointerEvent, type ReactNode, createContext, useContext, useId, useLayoutEffect, useRef, useState } from "react";
import { cx } from "../lib/cx";
import { type V2, clamp, fmt, linspace } from "../lib/num";

/** 1–4 are the working colours (see styles.css); ink and soft are greys. */
export type Tone = "1" | "2" | "3" | "4" | "ink" | "soft";

interface Frame {
  x: V2;
  y: V2;
  /** World to drawing units. */
  sx: (x: number) => number;
  sy: (y: number) => number;
  /** Drawing units per world unit. */
  kx: number;
  ky: number;
  iw: number;
  ih: number;
  toWorld: (clientX: number, clientY: number) => V2;
  /** Clips a curve to the plotting area. Dots, labels and handles are left whole. */
  clip: string;
}

const FrameContext = createContext<Frame | null>(null);

function useFrame(): Frame {
  const frame = useContext(FrameContext);
  if (!frame) throw new Error("Plot parts must sit inside a <Plot>");
  return frame;
}

const LEFT = 38;
const RIGHT = 12;
const TOP = 12;
const BOTTOM = 26;

/** Round-numbered tick positions covering [lo, hi]. */
export function ticks(lo: number, hi: number, want = 6): number[] {
  const raw = (hi - lo) / want;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const lead = raw / mag;
  const step = (lead < 1.5 ? 1 : lead < 3.5 ? 2 : lead < 7.5 ? 5 : 10) * mag;
  const out: number[] = [];
  for (let i = Math.ceil(lo / step - 1e-9); i * step <= hi + step * 1e-9; i++) out.push(Number((i * step).toFixed(10)));
  return out;
}

interface PlotProps {
  x: V2;
  y: V2;
  /** Height of the plotting area as a fraction of its width. */
  ratio?: number;
  /** Use the same scale on both axes, and work the height out from that. */
  equal?: boolean;
  xLabel?: string;
  yLabel?: string;
  /** What a screen reader calls the picture. */
  label: string;
  /** Called with the point under the pointer on press, and again as it drags. */
  onPick?: (p: V2, phase: "down" | "move") => void;
  fmtX?: (v: number) => string;
  fmtY?: (v: number) => string;
  xTicks?: number[];
  yTicks?: number[];
  /** Leave the zero lines no bolder than the rest, for axes where zero means nothing special (logarithms). */
  noAxes?: boolean;
  children?: ReactNode;
}

/** A set of axes. Everything drawn inside is given in the axes' own units. */
export function Plot({ x, y, ratio = 0.6, equal, xLabel, yLabel, label, onPick, fmtX = fmt, fmtY = fmt, xTicks, yTicks, noAxes, children }: PlotProps) {
  const svg = useRef<SVGSVGElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const clipId = `clip-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  // Draw at the size the picture is shown, so lettering and handles stay the
  // same size whether the plot has the column to itself or shares it.
  const [W, setW] = useState(440);
  useLayoutEffect(() => {
    const el = box.current!;
    const measure = () => setW(Math.round(clamp(el.clientWidth, 220, 900)));
    measure();
    const watcher = new ResizeObserver(measure);
    watcher.observe(el);
    return () => watcher.disconnect();
  }, []);
  const iw = W - LEFT - RIGHT;
  const ih = iw * (equal ? (y[1] - y[0]) / (x[1] - x[0]) : ratio);
  const H = ih + TOP + BOTTOM;
  const kx = iw / (x[1] - x[0]);
  const ky = ih / (y[1] - y[0]);
  const sx = (v: number) => LEFT + (v - x[0]) * kx;
  const sy = (v: number) => TOP + (y[1] - v) * ky;
  const toWorld = (clientX: number, clientY: number): V2 => {
    const rect = svg.current!.getBoundingClientRect();
    const px = ((clientX - rect.left) / rect.width) * W;
    const py = ((clientY - rect.top) / rect.height) * H;
    return [clamp(x[0] + (px - LEFT) / kx, x[0], x[1]), clamp(y[1] - (py - TOP) / ky, y[0], y[1])];
  };
  const frame: Frame = { x, y, sx, sy, kx, ky, iw, ih, toWorld, clip: `url(#${clipId})` };
  const xs = xTicks ?? ticks(x[0], x[1], clamp(Math.round(iw / 58), 3, 9));
  const ys = yTicks ?? ticks(y[0], y[1], clamp(Math.round(ih / 44), 3, 9));

  const press = (e: PointerEvent<SVGRectElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    onPick!(toWorld(e.clientX, e.clientY), "down");
  };
  const drag = (e: PointerEvent<SVGRectElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) onPick!(toWorld(e.clientX, e.clientY), "move");
  };

  return (
    <div className="plot-box" ref={box}>
      <svg ref={svg} className="plot" viewBox={`0 0 ${W} ${H.toFixed(1)}`} role="img" aria-label={label}>
        <defs>
          <clipPath id={clipId}>
            <rect x={LEFT} y={TOP} width={iw} height={ih} />
          </clipPath>
        </defs>
        <rect className="pl-bg" x={LEFT} y={TOP} width={iw} height={ih} />
        <g className="pl-grid">
          {xs.map((v) => (
            <line key={`x${v}`} x1={sx(v)} x2={sx(v)} y1={TOP} y2={TOP + ih} className={cx(v === 0 && !noAxes && "pl-axis")} />
          ))}
          {ys.map((v) => (
            <line key={`y${v}`} y1={sy(v)} y2={sy(v)} x1={LEFT} x2={LEFT + iw} className={cx(v === 0 && !noAxes && "pl-axis")} />
          ))}
        </g>
        <g className="pl-ticks" aria-hidden="true">
          {xs.map((v) => (
            <text key={`x${v}`} x={sx(v)} y={TOP + ih + 16} textAnchor="middle">
              {fmtX(v)}
            </text>
          ))}
          {ys.map((v) => (
            <text key={`y${v}`} x={LEFT - 7} y={sy(v) + 4} textAnchor="end">
              {fmtY(v)}
            </text>
          ))}
        </g>
        {onPick && <rect className="pl-pick" x={LEFT} y={TOP} width={iw} height={ih} onPointerDown={press} onPointerMove={drag} />}
        <FrameContext.Provider value={frame}>
          <g className="pl-layer">{children}</g>
        </FrameContext.Provider>
        <rect className="pl-frame" x={LEFT} y={TOP} width={iw} height={ih} />
        <g className="pl-names" aria-hidden="true">
          {xLabel && (
            <text x={LEFT + iw - 8} y={TOP + ih - 8} textAnchor="end">
              {xLabel}
            </text>
          )}
          {yLabel && (
            <text x={LEFT + 8} y={TOP + 16}>
              {yLabel}
            </text>
          )}
        </g>
    </svg>
    </div>
  );
}

/** Turns a run of points into a path, lifting the pen over gaps and across poles. */
function pathOf(pts: V2[], f: Frame): string {
  let d = "";
  let pen = false;
  let side = 0;
  const far = f.ih * 4;
  for (const [x, y] of pts) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      pen = false;
      continue;
    }
    const py = f.sy(y);
    const now = py < -far ? -1 : py > f.ih + far ? 1 : 0;
    // Off the top and then off the bottom: that was an asymptote, not a line.
    if (now !== 0 && side !== 0 && now !== side) pen = false;
    side = now;
    d += `${pen ? "L" : "M"}${f.sx(x).toFixed(1)} ${clamp(py, -far, f.ih + far).toFixed(1)}`;
    pen = true;
  }
  return d;
}

interface Stroke {
  tone?: Tone;
  dashed?: boolean;
  /** Line weight: thin for background families, bold for the one that matters. */
  weight?: "thin" | "normal" | "bold";
  opacity?: number;
}

const strokeClass = ({ tone = "1", dashed, weight = "normal" }: Stroke) =>
  cx("pl-curve", `tone-${tone}`, dashed && "dashed", weight !== "normal" && weight);

/** A curve through points given in order. NaN breaks it. */
export function Curve({ pts, ...stroke }: { pts: V2[] } & Stroke) {
  const f = useFrame();
  return <path className={strokeClass(stroke)} d={pathOf(pts, f)} opacity={stroke.opacity} clipPath={f.clip} />;
}

/** The graph of a function of x, over the whole window unless told otherwise. */
export function Fn({ f: fn, from, to, n = 240, ...stroke }: { f: (x: number) => number; from?: number; to?: number; n?: number } & Stroke) {
  const f = useFrame();
  const a = Math.max(from ?? f.x[0], f.x[0]);
  const b = Math.min(to ?? f.x[1], f.x[1]);
  if (!(b > a)) return null;
  const pts = linspace(a, b, n).map((x): V2 => [x, fn(x)]);
  return <path className={strokeClass(stroke)} d={pathOf(pts, f)} opacity={stroke.opacity} clipPath={f.clip} />;
}

/** Many short unconnected segments, such as a contour. */
export function Segments({ segs, ...stroke }: { segs: [V2, V2][] } & Stroke) {
  const f = useFrame();
  const d = segs.map(([a, b]) => `M${f.sx(a[0]).toFixed(1)} ${f.sy(a[1]).toFixed(1)}L${f.sx(b[0]).toFixed(1)} ${f.sy(b[1]).toFixed(1)}`).join("");
  return <path className={strokeClass(stroke)} d={d} opacity={stroke.opacity} clipPath={f.clip} />;
}

/** The region between a curve and a horizontal baseline. */
export function Area({ pts, base = 0, tone = "1" }: { pts: V2[]; base?: number; tone?: Tone }) {
  const f = useFrame();
  if (pts.length < 2) return null;
  const d = `${pathOf(pts, f)}L${f.sx(pts.at(-1)![0]).toFixed(1)} ${f.sy(base).toFixed(1)}L${f.sx(pts[0][0]).toFixed(1)} ${f.sy(base).toFixed(1)}Z`;
  return <path className={`pl-area tone-${tone}`} d={d} clipPath={f.clip} />;
}

/** A shaded rectangle. Leave a side out to run it to the edge of the window. */
export function Band({ x0, x1, y0, y1, tone = "soft" }: { x0?: number; x1?: number; y0?: number; y1?: number; tone?: Tone }) {
  const f = useFrame();
  const left = f.sx(Math.max(x0 ?? f.x[0], f.x[0]));
  const right = f.sx(Math.min(x1 ?? f.x[1], f.x[1]));
  const top = f.sy(Math.min(y1 ?? f.y[1], f.y[1]));
  const bottom = f.sy(Math.max(y0 ?? f.y[0], f.y[0]));
  if (right <= left || bottom <= top) return null;
  return <rect className={`pl-area tone-${tone}`} x={left} y={top} width={right - left} height={bottom - top} />;
}

function headPath(tx: number, ty: number, hx: number, hy: number, size: number): string {
  const len = Math.hypot(hx - tx, hy - ty) || 1;
  const ux = (hx - tx) / len;
  const uy = (hy - ty) / len;
  const bx = hx - ux * size;
  const by = hy - uy * size;
  const w = size * 0.55;
  return `M${(bx - uy * w).toFixed(1)} ${(by + ux * w).toFixed(1)}L${hx.toFixed(1)} ${hy.toFixed(1)}L${(bx + uy * w).toFixed(1)} ${(by - ux * w).toFixed(1)}`;
}

/** A straight line between two points, with an optional arrowhead at the second. */
export function Seg({ a, b, arrow, ...stroke }: { a: V2; b: V2; arrow?: boolean } & Stroke) {
  const f = useFrame();
  const [ax, ay, bx, by] = [f.sx(a[0]), f.sy(a[1]), f.sx(b[0]), f.sy(b[1])];
  const d = `M${ax.toFixed(1)} ${ay.toFixed(1)}L${bx.toFixed(1)} ${by.toFixed(1)}${arrow ? headPath(ax, ay, bx, by, 9) : ""}`;
  return <path className={strokeClass(stroke)} d={d} opacity={stroke.opacity} clipPath={f.clip} />;
}

/** An arrowhead on its own: at a point, facing along a direction given in world units. */
export function Arrow({ at, dir, tone = "1", size = 9 }: { at: V2; dir: V2; tone?: Tone; size?: number }) {
  const f = useFrame();
  const dx = dir[0] * f.kx;
  const dy = -dir[1] * f.ky;
  const len = Math.hypot(dx, dy);
  if (!(len > 1e-9)) return null;
  const hx = f.sx(at[0]) + (dx / len) * size * 0.5;
  const hy = f.sy(at[1]) + (dy / len) * size * 0.5;
  return <path className={`pl-curve tone-${tone}`} d={headPath(hx - dx, hy - dy, hx, hy, size)} clipPath={f.clip} />;
}

export function HLine({ y, label, ...stroke }: { y: number; label?: string } & Stroke) {
  const f = useFrame();
  const py = f.sy(y);
  if (!(y >= f.y[0] && y <= f.y[1])) return null;
  return (
    <g className={`tone-${stroke.tone ?? "soft"}`}>
      <line className={strokeClass({ tone: "soft", ...stroke })} x1={f.sx(f.x[0])} x2={f.sx(f.x[1])} y1={py} y2={py} />
      {label && (
        <text className="pl-label" x={f.sx(f.x[1]) - 8} y={py - 6} textAnchor="end">
          {label}
        </text>
      )}
    </g>
  );
}

export function VLine({ x, label, ...stroke }: { x: number; label?: string } & Stroke) {
  const f = useFrame();
  const px = f.sx(x);
  if (!(x >= f.x[0] && x <= f.x[1])) return null;
  return (
    <g className={`tone-${stroke.tone ?? "soft"}`}>
      <line className={strokeClass({ tone: "soft", ...stroke })} x1={px} x2={px} y1={f.sy(f.y[0])} y2={f.sy(f.y[1])} />
      {label && (
        <text className="pl-label" x={px + 6} y={f.sy(f.y[1]) + 16}>
          {label}
        </text>
      )}
    </g>
  );
}

/** A dot. Hollow ones mark unstable equilibria and points left out. */
export function Dot({ at, tone = "1", hollow, r = 4.5, label, dx = 9, dy = -8 }: { at: V2; tone?: Tone; hollow?: boolean; r?: number; label?: string; dx?: number; dy?: number }) {
  const f = useFrame();
  if (!Number.isFinite(at[0]) || !Number.isFinite(at[1])) return null;
  return (
    <g className={`tone-${tone}`}>
      <circle className={cx("pl-dot", hollow && "hollow")} cx={f.sx(at[0])} cy={f.sy(at[1])} r={r} />
      {label && (
        <text className="pl-label" x={f.sx(at[0]) + dx} y={f.sy(at[1]) + dy} textAnchor={dx < 0 ? "end" : "start"}>
          {label}
        </text>
      )}
    </g>
  );
}

/** Words on the picture, anchored at a point. */
export function Label({ at, children, tone = "soft", anchor = "start", dx = 0, dy = 0 }: { at: V2; children: string; tone?: Tone; anchor?: "start" | "middle" | "end"; dx?: number; dy?: number }) {
  const f = useFrame();
  return (
    <text className={`pl-label tone-${tone}`} x={f.sx(at[0]) + dx} y={f.sy(at[1]) + dy} textAnchor={anchor}>
      {children}
    </text>
  );
}

/** A slope field: one short segment per grid point, tilted to match y′ = f(x, y). */
export function SlopeField({ f: fn, nx = 24 }: { f: (x: number, y: number) => number; nx?: number }) {
  const f = useFrame();
  const ny = Math.max(4, Math.round((nx * f.ih) / f.iw));
  const half = Math.min(f.iw / nx, f.ih / ny) * 0.34;
  let d = "";
  for (let i = 0; i < nx; i++) {
    for (let j = 0; j < ny; j++) {
      const x = f.x[0] + ((i + 0.5) / nx) * (f.x[1] - f.x[0]);
      const y = f.y[0] + ((j + 0.5) / ny) * (f.y[1] - f.y[0]);
      const s = fn(x, y);
      if (Number.isNaN(s)) continue;
      let ux = 0;
      let uy = 1;
      if (Number.isFinite(s)) {
        const n = Math.hypot(f.kx, s * f.ky);
        ux = f.kx / n;
        uy = (-s * f.ky) / n;
      }
      const px = f.sx(x);
      const py = f.sy(y);
      d += `M${(px - ux * half).toFixed(1)} ${(py - uy * half).toFixed(1)}L${(px + ux * half).toFixed(1)} ${(py + uy * half).toFixed(1)}`;
    }
  }
  return <path className="pl-field" d={d} clipPath={f.clip} />;
}

/** A direction field for a system: arrows of equal length showing which way things move. */
export function VecField({ F, nx = 17 }: { F: (p: V2) => V2; nx?: number }) {
  const f = useFrame();
  const ny = Math.max(4, Math.round((nx * f.ih) / f.iw));
  const half = Math.min(f.iw / nx, f.ih / ny) * 0.3;
  let d = "";
  for (let i = 0; i < nx; i++) {
    for (let j = 0; j < ny; j++) {
      const x = f.x[0] + ((i + 0.5) / nx) * (f.x[1] - f.x[0]);
      const y = f.y[0] + ((j + 0.5) / ny) * (f.y[1] - f.y[0]);
      const [u, v] = F([x, y]);
      const n = Math.hypot(u * f.kx, v * f.ky);
      if (!(n > 1e-9)) continue;
      const ux = (u * f.kx) / n;
      const uy = (-v * f.ky) / n;
      const px = f.sx(x);
      const py = f.sy(y);
      const [hx, hy] = [px + ux * half, py + uy * half];
      d += `M${(px - ux * half).toFixed(1)} ${(py - uy * half).toFixed(1)}L${hx.toFixed(1)} ${hy.toFixed(1)}${headPath(px, py, hx, hy, 4.5)}`;
    }
  }
  return <path className="pl-field arrows" d={d} clipPath={f.clip} />;
}

interface HandleProps {
  at: V2;
  onDrag: (p: V2) => void;
  /** What a screen reader calls it. */
  name: string;
  tone?: Tone;
  /** Round positions to a multiple of this. */
  snap?: number;
  /** Keep x (or y) where it is, so the handle slides along a line. */
  lock?: "x" | "y";
}

/** A point that can be dragged, or moved with the arrow keys. */
export function Handle({ at, onDrag, name, tone = "1", snap, lock }: HandleProps) {
  const f = useFrame();
  const move = ([x, y]: V2) => {
    const round = (v: number) => (snap ? Math.round(v / snap) * snap : v);
    onDrag([lock === "x" ? at[0] : clamp(round(x), f.x[0], f.x[1]), lock === "y" ? at[1] : clamp(round(y), f.y[0], f.y[1])]);
  };
  const onKey = (e: KeyboardEvent) => {
    const stepX = snap ?? (f.x[1] - f.x[0]) / 50;
    const stepY = snap ?? (f.y[1] - f.y[0]) / 50;
    const delta: Record<string, V2> = { ArrowLeft: [-stepX, 0], ArrowRight: [stepX, 0], ArrowUp: [0, stepY], ArrowDown: [0, -stepY] };
    const by = delta[e.key];
    if (!by) return;
    e.preventDefault();
    move([at[0] + by[0], at[1] + by[1]]);
  };
  const onDown = (e: PointerEvent<SVGGElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    e.currentTarget.focus({ preventScroll: true });
  };
  const onMove = (e: PointerEvent<SVGGElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) move(f.toWorld(e.clientX, e.clientY));
  };
  return (
    <g
      className={`pl-handle tone-${tone}`}
      tabIndex={0}
      role="slider"
      aria-label={`${name}. Arrow keys move it.`}
      aria-valuenow={Number((lock === "x" ? at[1] : at[0]).toFixed(2))}
      aria-valuetext={lock === "x" ? fmt(at[1]) : lock === "y" ? fmt(at[0]) : `${fmt(at[0])}, ${fmt(at[1])}`}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onKeyDown={onKey}
    >
      <circle className="pl-hit" cx={f.sx(at[0])} cy={f.sy(at[1])} r={18} />
      <circle className="pl-halo" cx={f.sx(at[0])} cy={f.sy(at[1])} r={11} />
      <circle className="pl-knob" cx={f.sx(at[0])} cy={f.sy(at[1])} r={6} />
    </g>
  );
}
