import { useEffect, useRef, useState } from "react";
import { Quiz } from "./components/ui";
import { LESSONS } from "./lessons";
import { cx } from "./lib/cx";
import { useProgress } from "./lib/progress";
import { Sandbox } from "./sandbox/Sandbox";

type Route = { page: "learn"; index: number } | { page: "sandbox" };

function readRoute(hash: string): Route {
  const [, page, slug] = hash.split("/");
  if (page === "sandbox") return { page: "sandbox" };
  const index = LESSONS.findIndex((l) => l.slug === slug);
  return { page: "learn", index: Math.max(0, index) };
}

const two = (n: number) => String(n).padStart(2, "0");

export function App() {
  const [route, setRoute] = useState<Route>(() => readRoute(location.hash));
  const heading = useRef<HTMLHeadingElement>(null);
  const firstRender = useRef(true);
  // Remember the chapter being read, so "Learn" comes back to it from the sandbox.
  const lastChapter = useRef(0);
  if (route.page === "learn") lastChapter.current = route.index;

  useEffect(() => {
    const onHash = () => setRoute(readRoute(location.hash));
    addEventListener("hashchange", onHash);
    return () => removeEventListener("hashchange", onHash);
  }, []);

  const key = route.page === "learn" ? LESSONS[route.index].slug : "sandbox";
  useEffect(() => {
    document.title = route.page === "learn" ? `${LESSONS[route.index].title} · Diff Eq Lab` : "Sandbox · Diff Eq Lab";
    // On a change of page, start at the top with focus on the new heading.
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    scrollTo(0, 0);
    heading.current?.focus({ preventScroll: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return (
    <div className="page">
      <header className="masthead">
        <a className="wordmark" href={`#/learn/${LESSONS[0].slug}`}>
          <span className="wordmark-mark" aria-hidden="true">
            dy/dx
          </span>
          Diff Eq Lab
        </a>
        <nav aria-label="Sections">
          <a href={`#/learn/${LESSONS[lastChapter.current].slug}`} aria-current={route.page === "learn" ? "page" : undefined}>
            Learn
          </a>
          <a href="#/sandbox" aria-current={route.page === "sandbox" ? "page" : undefined}>
            Sandbox
          </a>
        </nav>
      </header>

      {route.page === "sandbox" ? (
        <main>
          <Sandbox headingRef={heading} />
        </main>
      ) : (
        <LessonPage index={route.index} headingRef={heading} />
      )}

      <footer className="colophon">
        A refresher on ordinary differential equations for someone who has the calculus and wants the subject back.
        The pictures are computed in your browser as you drag. A sibling of{" "}
        <a href="https://shoemakerc.github.io/matrix-lab/">Matrix Lab</a>; part of{" "}
        <a href="https://shoemakerc.github.io/">shoemakerc.github.io</a>.
      </footer>
    </div>
  );
}

function LessonPage({ index, headingRef }: { index: number; headingRef: React.RefObject<HTMLHeadingElement | null> }) {
  const lesson = LESSONS[index];
  const prev = LESSONS[index - 1];
  const next = LESSONS[index + 1];
  const { Body } = lesson;
  const strip = useRef<HTMLElement>(null);
  const progress = useProgress();

  // On a phone the chapter list is a sideways strip: keep the current chapter in view.
  useEffect(() => {
    const nav = strip.current;
    const link = nav?.querySelector<HTMLElement>("a.on");
    if (nav && link) nav.scrollLeft = link.offsetLeft - (nav.clientWidth - link.clientWidth) / 2;
  }, [index]);

  return (
    <div className="learn">
      <nav className="chapters" aria-label="Chapters" ref={strip}>
        <ol>
          {LESSONS.map((l, i) => {
            const done = (progress[l.slug] ?? []).filter((q) => q < l.quiz.length).length === l.quiz.length;
            return (
              <li key={l.slug}>
                <a href={`#/learn/${l.slug}`} className={cx(i === index && "on")} aria-current={i === index ? "page" : undefined}>
                  <span className="chapter-no">{two(i + 1)}</span>
                  <span className="chapter-title">{l.title}</span>
                  {done && (
                    <span className="chapter-tick" title="Questions answered">
                      <span aria-hidden="true">✓</span>
                      <span className="sr-only">, questions answered</span>
                    </span>
                  )}
                </a>
              </li>
            );
          })}
        </ol>
      </nav>
      <main className="lesson">
        <header className="lesson-head">
          <p className="kicker">
            Chapter {two(index + 1)} of {LESSONS.length}
          </p>
          <h1 ref={headingRef} tabIndex={-1}>
            {lesson.title}
          </h1>
          <p className="dek">{lesson.dek}</p>
        </header>
        <div className="prose" key={lesson.slug}>
          <Body />
        </div>
        <Quiz key={`quiz-${lesson.slug}`} slug={lesson.slug} questions={lesson.quiz} />
        <nav className="pager" aria-label="Previous and next chapter">
          {prev ? (
            <a href={`#/learn/${prev.slug}`} rel="prev">
              <span>&larr; Previous</span>
              {prev.title}
            </a>
          ) : (
            <span />
          )}
          {next ? (
            <a href={`#/learn/${next.slug}`} rel="next" className="next">
              <span>Next &rarr;</span>
              {next.title}
            </a>
          ) : (
            <a href="#/sandbox" className="next">
              <span>Next &rarr;</span>
              Try your own equations
            </a>
          )}
        </nav>
      </main>
    </div>
  );
}
