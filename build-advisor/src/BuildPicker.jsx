import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { fetchLinkedBuild, readBuildFile } from "./builds";

export default function BuildPicker({ builds, selectedId, error, onPick, onLoad, onClose }) {
  const dialogRef = useRef(null);
  const [filter, setFilter] = useState("All");
  const [link, setLink] = useState("");
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    dialogRef.current.showModal();
    dialogRef.current.focus();
  }, []);

  const races = [...new Set(builds.map(b => b.race))].sort();
  const matchups = [...new Set(builds.map(b => b.matchup))].sort();
  const filters = ["All", ...(races.length > 1 ? races : []), ...matchups];
  const shown = builds.filter(b => filter === "All" || b.race === filter || b.matchup === filter);

  async function load(promise) {
    setLoadError("");
    try {
      onLoad(await promise);
    } catch (err) {
      setLoadError(err.message);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      tabIndex={-1}
      className="picker"
      aria-label="Choose a build"
      onClose={onClose}
      onClick={e => e.target === dialogRef.current && dialogRef.current.close()}
    >
      <div className="picker-body">
        <header className="picker-head">
          <h2>Build orders</h2>
          <button className="text-button" onClick={() => dialogRef.current.close()}>Close</button>
        </header>

        {matchups.length > 1 && (
          <div className="filters">
            {filters.map(f => (
              <button key={f} aria-pressed={filter === f} onClick={() => setFilter(f)}>{f}</button>
            ))}
          </div>
        )}

        {error && <p className="error" role="alert">{error}</p>}

        <ul className="build-list">
          {shown.map(b => (
            <li key={b.id}>
              <button
                data-race={b.race}
                aria-current={b.id === selectedId || undefined}
                onClick={() => onPick(b.id)}
              >
                <span className="matchup">{b.matchup}</span>
                <span>
                  <span className="build-name">{b.name}</span>
                  {b.style && <span className="build-style">{b.style}</span>}
                </span>
              </button>
            </li>
          ))}
        </ul>

        <details className="own-build">
          <summary>Load your own build file</summary>
          <label>
            From this device
            <input
              type="file"
              accept=".json,application/json"
              onChange={e => e.target.files[0] && load(readBuildFile(e.target.files[0]))}
            />
          </label>
          <form onSubmit={e => { e.preventDefault(); load(fetchLinkedBuild(link)); }}>
            <label htmlFor="build-link">From a link</label>
            <div className="link-row">
              <input
                id="build-link"
                type="url"
                required
                placeholder="https://example.com/build.json"
                value={link}
                onChange={e => setLink(e.target.value)}
              />
              <button>Load</button>
            </div>
          </form>
          {loadError && <p className="error" role="alert">{loadError}</p>}
          <Link to="/tutorial">How to write a build file</Link>
        </details>
      </div>
    </dialog>
  );
}
