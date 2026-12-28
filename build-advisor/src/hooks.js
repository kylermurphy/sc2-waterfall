import { useCallback, useEffect, useState } from "react";

// Whole seconds of game time. Reads the clock rather than counting ticks, so it
// stays right when a phone slows down timers.
export function useGameClock() {
  const [startedAt, setStartedAt] = useState(null);
  const [banked, setBanked] = useState(0);
  const [now, setNow] = useState(0);

  const running = startedAt !== null;
  const elapsed = banked + (running ? Math.max(0, now - startedAt) : 0);

  useEffect(() => {
    if (!running) return;
    const tick = () => setNow(Date.now());
    const id = setInterval(tick, 200);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [running]);

  const start = () => {
    const t = Date.now();
    setNow(t);
    setStartedAt(t);
  };
  const pause = () => {
    setBanked(banked + Date.now() - startedAt);
    setStartedAt(null);
  };
  const reset = useCallback(() => {
    setStartedAt(null);
    setBanked(0);
  }, []);

  return { seconds: Math.floor(elapsed / 1000), running, start, pause, reset };
}

export const canKeepAwake = "wakeLock" in navigator;

// Browsers drop the lock when the page is hidden, so take it again on return.
export function useKeepAwake(enabled) {
  useEffect(() => {
    if (!enabled || !canKeepAwake) return;
    let lock = null;
    let cancelled = false;
    const acquire = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const next = await navigator.wakeLock.request("screen");
        if (cancelled) next.release();
        else lock = next;
      } catch {
        // Refused, for example in battery saver. The timer still works.
      }
    };
    acquire();
    document.addEventListener("visibilitychange", acquire);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", acquire);
      lock?.release();
    };
  }, [enabled]);
}
