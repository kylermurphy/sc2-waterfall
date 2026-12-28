A build order is a JSON file with a name, a race and a list of steps. You can load
one from your device or a link to try it, or add it to the site for good.

## A whole build

```json
{
  "name": "Reaper Expand",
  "race": "Terran",
  "matchup": "TvZ",
  "style": "Economic",
  "steps": [
    { "supply": 14, "time": "0:17", "action": "Supply Depot" },
    { "supply": 16, "time": "0:42", "action": "Barracks", "note": "Reaper first" },
    { "supply": 19, "time": "1:27", "action": "Reaper, Orbital Command" }
  ]
}
```

## Fields

- `name` and `race` are required. The race is `Terran`, `Zerg` or `Protoss` and sets the colours.
- `matchup` and `style` are optional.
- Each step needs a `supply` number, a `time` as `m:ss` and an `action`.
- Separate actions that happen together with a comma, and write counts as `x2`.
- `note` is optional and shows under the action.

## Add a build to the site

Copy the rows of a build from Spawning Tool into a text file, then run:

```bash
python scripts/add_build.py --name "Reaper Expand" --matchup TvZ build.txt
```

The script writes the build file and updates the build list. The site publishes
itself when the change reaches the `main` branch.
