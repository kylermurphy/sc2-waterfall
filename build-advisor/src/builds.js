export function parseTime(time) {
  const [m, s] = time.split(":").map(n => Number(n) || 0);
  return m * 60 + (s || 0);
}

export function formatTime(seconds) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

// Tolerant: extra keys are allowed.
export function validateBuild(json) {
  return Boolean(
    json &&
      typeof json.name === "string" &&
      typeof json.race === "string" &&
      Array.isArray(json.steps) &&
      json.steps.length > 0 &&
      json.steps.every(
        s =>
          s &&
          typeof s.time === "string" &&
          typeof s.supply === "number" &&
          typeof s.action === "string"
      )
  );
}

// Order steps by time and merge steps that share a time, so none is skipped.
export function toTimeline(build) {
  const timeline = [];
  const steps = build.steps
    .map(step => ({ ...step, start: parseTime(step.time) }))
    .sort((a, b) => a.start - b.start);

  for (const step of steps) {
    const actions = step.action.split(",").map(a => a.trim()).filter(Boolean);
    const last = timeline[timeline.length - 1];
    if (last && last.start === step.start) {
      last.actions.push(...actions);
      last.note = [last.note, step.note].filter(Boolean).join(". ");
    } else {
      timeline.push({ start: step.start, supply: step.supply, note: step.note, actions });
    }
  }
  return timeline;
}

async function fetchBuild(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error("Couldn't find that build");
  const json = await res.json().catch(() => {
    throw new Error("That link isn't a JSON build file");
  });
  if (!validateBuild(json)) throw new Error("That file isn't in the build format");
  return json;
}

const BUILDS_URL = `${import.meta.env.BASE_URL}build-orders/`;

export const fetchIndex = () => fetch(`${BUILDS_URL}index.json`).then(r => r.json());

export const fetchSavedBuild = id => fetchBuild(`${BUILDS_URL}${encodeURIComponent(id)}.json`);

export function fetchLinkedBuild(url) {
  // GitHub file pages are HTML; their raw version is the JSON itself.
  const raw = url
    .replace(/^https:\/\/github\.com\/(.+?)\/blob\//, "https://raw.githubusercontent.com/$1/");
  return fetchBuild(raw);
}

export async function readBuildFile(file) {
  let json;
  try {
    json = JSON.parse(await file.text());
  } catch {
    throw new Error("That file isn't valid JSON");
  }
  if (!validateBuild(json)) throw new Error("That file isn't in the build format");
  return json;
}
