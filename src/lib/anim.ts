import { useEffect, useRef, useState } from "react";

/** A clock that runs from 0 to `duration` seconds when played. */
export function usePlayer(duration: number, speed = 1) {
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(false);
  const now = useRef(0);

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    const tick = (stamp: number) => {
      const dt = Math.min(0.1, (stamp - last) / 1000);
      last = stamp;
      const next = now.current + dt * speed;
      if (next >= duration) {
        now.current = duration;
        setT(duration);
        setPlaying(false);
        return;
      }
      now.current = next;
      setT(next);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, duration, speed]);

  const seek = (v: number) => {
    now.current = v;
    setT(v);
  };
  return {
    t,
    playing,
    seek,
    pause: () => setPlaying(false),
    play: () => {
      if (now.current >= duration) seek(0);
      setPlaying(true);
    },
    restart: () => {
      seek(0);
      setPlaying(true);
    },
  };
}
