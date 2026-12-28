"""Add a pasted build order to the site.

    python scripts/add_build.py --name "Reaper Expand" build.txt
    pbpaste | python scripts/add_build.py --name "Reaper Expand" --matchup TvZ

Each row is supply, time, action and an optional note, as copied from the
table on a Spawning Tool build page.
"""
import argparse
import re
import sys
from pathlib import Path

from build_format import make_build, parse_text, save_build, slugify


def main():
    parser = argparse.ArgumentParser(description=__doc__,
                                     formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("file", nargs="?", help="text file to read (default: standard input)")
    parser.add_argument("--name", required=True)
    parser.add_argument("--race", choices=["Terran", "Zerg", "Protoss"],
                        help="worked out from the steps if left out")
    parser.add_argument("--matchup", help="for example TvZ; defaults to any opponent, such as TvX")
    parser.add_argument("--style", help="for example Economic, All-In or Timing Attack")
    parser.add_argument("--url", help="where the build came from")
    parser.add_argument("--replace", action="store_true", help="overwrite an existing build")
    args = parser.parse_args()

    text = Path(args.file).read_text(encoding="utf-8") if args.file else sys.stdin.read()
    steps, skipped = parse_text(text)
    for line in skipped:
        print(f"Skipped, not a build step: {line}", file=sys.stderr)

    try:
        build = make_build(args.name, steps, args.race, args.matchup, args.style, args.url)
        url_id = re.search(r"/build/(\d+)", args.url or "")
        path = save_build(url_id[1] if url_id else slugify(build["name"]), build,
                          replace=args.replace)
    except (ValueError, FileExistsError) as error:
        sys.exit(f"Error: {error}")
    print(f"Saved {path.name}: {build['name']} ({build['matchup']}), {len(build['steps'])} steps")


if __name__ == "__main__":
    main()
