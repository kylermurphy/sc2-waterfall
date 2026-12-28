import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import BuildPicker from "./BuildPicker";
import { fetchIndex, fetchSavedBuild, formatTime, toTimeline, validateBuild } from "./builds";
import { canKeepAwake, useGameClock, useKeepAwake } from "./hooks";

const LAST_BUILD = "build-advisor:last"; // { id } for a build on the site, { build } for a loaded file

function readLastBuild() {
  try {
    return JSON.parse(localStorage.getItem(LAST_BUILD)) || {};
  } catch {
    return {};
  }
}

function rememberBuild(value) {
  try {
    localStorage.setItem(LAST_BUILD, JSON.stringify(value));
  } catch {
    // Storage can be full or blocked; the build still loads.
  }
}

function Actions({ actions }) {
  return actions.map((action, i) => {
    const [, name, count] = action.match(/^(.*?)(?:\s+(x\d+))?$/);
    return (
      <span className="action" key={i}>
        {name}
        {count && <b className="count">{count}</b>}
        {i < actions.length - 1 && ", "}
      </span>
    );
  });
}

function Step({ step, seconds, done }) {
  return (
    <li className={done ? "step done" : "step"}>
      <span className="step-time">{formatTime(step.start)}</span>
      <span className="step-main">
        <Actions actions={step.actions} />
      </span>
      <span className="step-side">
        <span className="step-supply" aria-label={`${step.supply} supply`}>{step.supply}</span>
        {!done && <span className="step-in">in {formatTime(step.start - seconds)}</span>}
      </span>
      {step.note && !done && <span className="note">{step.note}</span>}
    </li>
  );
}

export default function BuildAdvisor() {
  const [builds, setBuilds] = useState([]);
  const [build, setBuild] = useState(null);
  const [buildId, setBuildId] = useState(null);
  const [picking, setPicking] = useState(false);
  const [error, setError] = useState("");
  const [muted, setMuted] = useState(false);
  const [keepAwake, setKeepAwake] = useState(true);
  const audioRef = useRef(null);
  const queueRef = useRef(null);

  const { seconds, running, start, pause, reset } = useGameClock();
  useKeepAwake(keepAwake && running);

  const showBuild = useCallback((next, id = null) => {
    setBuild(next);
    setBuildId(id);
    setError("");
    setPicking(false);
    reset();
    rememberBuild(id ? { id } : { build: next });
  }, [reset]);

  const pickBuild = useCallback(async id => {
    try {
      showBuild(await fetchSavedBuild(id), id);
    } catch (err) {
      setError(err.message);
      setPicking(true);
    }
  }, [showBuild]);

  useEffect(() => {
    fetchIndex().then(setBuilds).catch(() => setError("Couldn't load the build list"));

    const linked = new URLSearchParams(window.location.search).get("build");
    const last = readLastBuild();
    if (linked || last.id) pickBuild(linked || last.id);
    else if (validateBuild(last.build)) showBuild(last.build);
    else setPicking(true);
  }, [pickBuild, showBuild]);

  const timeline = useMemo(() => (build ? toTimeline(build) : []), [build]);
  const current = timeline.findLastIndex(step => step.start <= seconds);
  const step = timeline[current];
  const next = timeline[current + 1];

  // Chime as each step comes up, and keep it at the top of the list.
  const previous = useRef(current);
  useEffect(() => {
    if (running && !muted && current > previous.current) {
      audioRef.current.currentTime = 0;
      audioRef.current.play().catch(() => {});
    }
    previous.current = current;
    queueRef.current?.scrollTo({ top: 0 });
  }, [current, running, muted]);

  function handleStart() {
    // Phones only allow sound that was first played from a tap.
    const audio = audioRef.current;
    audio.muted = true;
    audio.play()
      .then(() => {
        audio.pause();
        audio.currentTime = 0;
      })
      .catch(() => {})
      .finally(() => { audio.muted = false; });
    start();
  }

  const from = step ? step.start : 0;
  const progress = next ? (seconds - from) / (next.start - from) : 1;

  return (
    <div className="app" data-race={build?.race}>
      <button className="build-title" onClick={() => setPicking(true)}>
        {build?.matchup && <span className="matchup">{build.matchup}</span>}
        <span className="build-name">{build ? build.name : "Choose a build"}</span>
        <span className="change">Change</span>
      </button>

      <section className="hud">
        <div className="clock" role="timer" aria-label={`Game time ${formatTime(seconds)}`}>
          {[...formatTime(seconds)].map((c, i) => (
            <span key={i} className={c === ":" ? "colon" : undefined}>{c}</span>
          ))}
        </div>

        {build && (
          <div className="now frame" key={current}>
            <div className="now-head">
              <span>{step ? "Now" : "Get ready"}</span>
              {step && <span>{step.supply} supply</span>}
            </div>
            <div className="now-actions">
              {step
                ? <Actions actions={step.actions} />
                : <span className="action">{running ? "First step coming up" : "Press Start with your game"}</span>}
            </div>
            {step?.note && <p className="note">{step.note}</p>}
            <div className="now-next">
              <span>{next ? "Next" : "Last step"}</span>
              <div className="bar"><i style={{ transform: `scaleX(${progress})` }} /></div>
              {next && <span className="countdown">{formatTime(next.start - seconds)}</span>}
            </div>
          </div>
        )}
      </section>

      <section className="queue" ref={queueRef} aria-label="Upcoming steps">
        <ol>
          {timeline.slice(current + 1).map(s => <Step key={s.start} step={s} seconds={seconds} />)}
        </ol>
        {current > 0 && (
          <>
            <h2>Done</h2>
            <ol>
              {timeline.slice(0, current).reverse().map(s => <Step key={s.start} step={s} done />)}
            </ol>
          </>
        )}
      </section>

      <footer className="console">
        <button onClick={reset} disabled={!running && seconds === 0}>Reset</button>
        <button className="primary" disabled={!build} onClick={running ? pause : handleStart}>
          {running ? "Pause" : seconds > 0 ? "Resume" : "Start"}
        </button>
        <button aria-pressed={!muted} onClick={() => setMuted(m => !m)}>
          Sound <small>{muted ? "Off" : "On"}</small>
        </button>
        {canKeepAwake && (
          <button aria-pressed={keepAwake} onClick={() => setKeepAwake(k => !k)}>
            Stay lit <small>{keepAwake ? "On" : "Off"}</small>
          </button>
        )}
      </footer>

      {picking && (
        <BuildPicker
          builds={builds}
          selectedId={buildId}
          error={error}
          onPick={pickBuild}
          onLoad={showBuild}
          onClose={() => setPicking(false)}
        />
      )}

      <audio ref={audioRef} src={`${import.meta.env.BASE_URL}audio/notification.mp3`} preload="auto" />
    </div>
  );
}
