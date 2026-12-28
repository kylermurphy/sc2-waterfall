"""Shared helpers for reading, checking and saving build order files."""
import json
import re
from pathlib import Path

BUILD_DIR = Path(__file__).resolve().parent.parent / "build-advisor/public/build-orders"

RACE_WORDS = {
    "Terran": ["scv", "supply depot", "barracks", "refinery", "orbital command",
               "command center", "marine", "starport", "bunker"],
    "Zerg": ["drone", "overlord", "hatchery", "spawning pool", "extractor",
             "zergling", "queen", "lair", "roach"],
    "Protoss": ["probe", "pylon", "gateway", "assimilator", "nexus",
                "cybernetics core", "warp gate", "stargate", "zealot"],
}

TIME = r"\d+:[0-5]\d"
ROW = re.compile(rf"^(?:(?P<s1>\d+)\s+(?P<t1>{TIME})|(?P<t2>{TIME})\s+(?P<s2>\d+))\s+(?P<rest>\S.*)$")
# Spawning Tool ends its titles with the matchup and style: "Name (TvX All-In)"
TITLE_TAG = re.compile(r"\s*\(([TZPR]v[TZPRX])(?:\s+([^()]+))?\)\s*$")


def seconds(time):
    minutes, secs = time.split(":")
    return int(minutes) * 60 + int(secs)


def parse_text(text):
    """Turn pasted rows of supply, time, action, note into steps.

    Returns (steps, skipped_lines). Columns are split on tabs or 2+ spaces.
    """
    steps, skipped = [], []
    for line in text.splitlines():
        line = line.strip()
        if not line:
            continue
        match = ROW.match(line)
        if not match:
            skipped.append(line)
            continue
        cols = [c.strip() for c in re.split(r"\t+|\s{2,}", match["rest"]) if c.strip()]
        steps.append(make_step(match["s1"] or match["s2"], match["t1"] or match["t2"],
                               cols[0], " ".join(cols[1:])))
    return steps, skipped


def make_step(supply, time, action, note=""):
    step = {"supply": int(supply), "time": time, "action": action}
    if note:
        step["note"] = note
    return step


def tidy_steps(steps):
    """Sort steps by time and resolve Spawning Tool's placeholder "Action" rows.

    A placeholder takes its note as the action; with no note it says nothing
    and is dropped.
    """
    tidy = []
    for step in steps:
        if step["action"].lower() == "action":
            if not step.get("note"):
                continue
            step = make_step(step["supply"], step["time"], step["note"])
        tidy.append(step)
    return sorted(tidy, key=lambda s: seconds(s["time"]))


def guess_race(steps):
    text = " ".join(s["action"].lower() for s in steps)
    scores = {race: sum(text.count(w) for w in words) for race, words in RACE_WORDS.items()}
    best = max(scores, key=scores.get)
    return best if scores[best] else "Unknown"


def make_build(name, steps, race=None, matchup=None, style=None, source=None):
    tag = TITLE_TAG.search(name)
    if tag:
        name = name[:tag.start()]
        matchup = matchup or tag[1]
        style = style or tag[2]
    steps = tidy_steps(steps)
    if not steps:
        raise ValueError(f"No steps found for {name!r}")
    race = race or guess_race(steps)
    if race == "Unknown":
        raise ValueError(f"Can't tell the race of {name!r}; pass it explicitly")
    build = {"name": name.strip(), "race": race, "matchup": matchup or f"{race[0]}vX"}
    if style:
        build["style"] = style
    if source:
        build["source"] = source
    build["steps"] = steps
    return build


def slugify(name):
    return re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")


def write_json(path, data):
    path.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def rebuild_index(build_dir=BUILD_DIR):
    """Regenerate index.json, which feeds the site's build list."""
    index = []
    for path in build_dir.glob("*.json"):
        if path.name == "index.json":
            continue
        build = json.loads(path.read_text(encoding="utf-8"))
        entry = {"id": path.stem}
        entry.update({k: build[k] for k in ("name", "race", "matchup", "style") if k in build})
        index.append(entry)
    index.sort(key=lambda b: b["name"].lower())
    write_json(build_dir / "index.json", index)
    return index


def save_build(build_id, build, build_dir=BUILD_DIR, replace=False):
    path = build_dir / f"{build_id}.json"
    if path.exists() and not replace:
        raise FileExistsError(f"{path.name} already exists; use --replace to overwrite it")
    write_json(path, build)
    rebuild_index(build_dir)
    return path
