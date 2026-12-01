import { type ReactNode, useState } from "react";
import { cx } from "../lib/cx";
import { fmt } from "../lib/num";
import { clearChapter, markSolved, useProgress } from "../lib/progress";

/** An interactive panel inside a chapter. */
export function Figure({ title, caption, children }: { title?: ReactNode; caption?: ReactNode; children: ReactNode }) {
  return (
    <figure className="fig">
      {title && <div className="fig-title">{title}</div>}
      <div className="fig-body">{children}</div>
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  );
}

/** The one-paragraph reminder at the top of a chapter. */
export function Recap({ children }: { children: ReactNode }) {
  return (
    <aside className="recap">
      <div className="recap-tag">The short version</div>
      {children}
    </aside>
  );
}

export function Segmented<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { value: T; label: ReactNode }[]; onChange: (v: T) => void }) {
  return (
    <span className="seg" role="group" aria-label={label}>
      {options.map((o) => (
        <button type="button" key={o.value} className={cx(o.value === value && "on")} aria-pressed={o.value === value} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </span>
  );
}

/** A row of presets, one of which may be the current choice. */
export function Chips<T extends string>({ label, value, options, onChange }: { label: string; value: T | null; options: { value: T; label: ReactNode }[]; onChange: (v: T) => void }) {
  return (
    <div className="chips" role="group" aria-label={label}>
      {options.map((o) => (
        <button type="button" key={o.value} className={cx(o.value === value && "on")} aria-pressed={o.value === value} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

interface SliderProps {
  label: ReactNode;
  /** A plain-text name for screen readers when the label is typeset maths. */
  name?: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (v: number) => void;
  /** Overrides how the value is written. */
  show?: ReactNode;
}

export function Slider({ label, name, value, min, max, step = 0.01, onChange, show }: SliderProps) {
  return (
    <label className="slider">
      <span>
        {label} = <strong>{show ?? fmt(value)}</strong>
      </span>
      <input type="range" aria-label={name} min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  );
}

export function Check({ checked, onChange, children }: { checked: boolean; onChange: (v: boolean) => void; children: ReactNode }) {
  return (
    <label className="check">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      {children}
    </label>
  );
}

/** A worked solution, shown one line at a time so you can try the next one first. */
export function Steps({ title, steps }: { title: ReactNode; steps: { head: ReactNode; body: ReactNode }[] }) {
  const [shown, setShown] = useState(1);
  return (
    <Figure title={title}>
      <ol className="steps" aria-live="polite">
        {steps.slice(0, shown).map((s, i) => (
          <li key={i}>
            <div className="step-head">{s.head}</div>
            <div className="step-body">{s.body}</div>
          </li>
        ))}
      </ol>
      <div className="controls">
        <button type="button" className="primary" disabled={shown >= steps.length} onClick={() => setShown(shown + 1)}>
          Next step
        </button>
        <button type="button" disabled={shown >= steps.length} onClick={() => setShown(steps.length)}>
          Show all
        </button>
        <button type="button" disabled={shown === 1} onClick={() => setShown(1)}>
          Start over
        </button>
        <span className="controls-note">
          Step {shown} of {steps.length}
        </span>
      </div>
    </Figure>
  );
}

export interface Question {
  ask: ReactNode;
  options: ReactNode[];
  answer: number;
  /** Shown once the right answer is picked. */
  why: ReactNode;
}

function QuizItem({ slug, index, q }: { slug: string; index: number; q: Question }) {
  const solved = (useProgress()[slug] ?? []).includes(index);
  const [wrong, setWrong] = useState<number[]>([]);
  const choose = (i: number) => {
    if (i === q.answer) markSolved(slug, index);
    else if (!wrong.includes(i)) setWrong([...wrong, i]);
  };
  return (
    <li className={cx("quiz-item", solved && "solved")}>
      <div className="quiz-ask">{q.ask}</div>
      <div className="quiz-options" role="group" aria-label={`Answers to question ${index + 1}`}>
        {q.options.map((o, i) => {
          const right = solved && i === q.answer;
          const missed = wrong.includes(i);
          return (
            <button type="button" key={i} className={cx(right && "right", missed && "wrong")} disabled={solved || missed} onClick={() => choose(i)}>
              <span className="quiz-mark" aria-hidden="true">
                {right ? "✓" : missed ? "✕" : String.fromCharCode(97 + i)}
              </span>
              <span>{o}</span>
              {right && <span className="sr-only"> (correct)</span>}
              {missed && <span className="sr-only"> (not this one)</span>}
            </button>
          );
        })}
      </div>
      <div className="quiz-why" aria-live="polite">
        {solved ? q.why : wrong.length > 0 ? <em>Not that one. Have another go.</em> : null}
      </div>
    </li>
  );
}

/** A few questions at the end of a chapter. Right answers are remembered. */
export function Quiz({ slug, questions }: { slug: string; questions: Question[] }) {
  const done = (useProgress()[slug] ?? []).filter((i) => i < questions.length).length;
  // Bumped on "Try again", to give every question a fresh start.
  const [round, setRound] = useState(0);
  return (
    <section className="quiz" aria-label="Check yourself">
      <div className="quiz-head">
        <h2>Check yourself</h2>
        <span className="controls">
          <span className="controls-note">
            {done} of {questions.length} answered
          </span>
          {done > 0 && (
            <button
              type="button"
              onClick={() => {
                clearChapter(slug);
                setRound(round + 1);
              }}
            >
              Try again
            </button>
          )}
        </span>
      </div>
      <ol>
        {questions.map((q, i) => (
          <QuizItem key={`${round}-${i}`} slug={slug} index={i} q={q} />
        ))}
      </ol>
    </section>
  );
}
