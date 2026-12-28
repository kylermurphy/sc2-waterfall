import sys
import re
from pathlib import Path

import requests
from bs4 import BeautifulSoup

from build_format import BUILD_DIR, make_build, make_step, save_build

def extract_build_id(url: str) -> str:
    match = re.search(r"/build/(\d+)", url)
    if not match:
        raise ValueError(f"Invalid Spawning Tool URL: {url}")
    return match.group(1)

def ingest_build(url: str):
    build_id = extract_build_id(url)
    build_file = BUILD_DIR / f"{build_id}.json"

    if build_file.exists():
        print(f"✔ {build_id} already ingested, skipping")
        return

    print(f"⏬ Fetching {build_id}")
    res = requests.get(url, timeout=15)
    res.raise_for_status()

    soup = BeautifulSoup(res.text, "html.parser")

    title = soup.select_one("h1")
    title = title.text.strip() if title else f"Build {build_id}"

    steps = []
    for row in soup.select("table.build-table tr"):
        cols = [c.text.strip() for c in row.select("td")]
        if len(cols) < 3:
            continue

        supply, time, action = cols[:3]
        if ":" not in time or not supply.isdigit():
            continue

        steps.append(make_step(supply, time, action, cols[3] if len(cols) > 3 else ""))

    save_build(build_id, make_build(title, steps, source=url))
    print(f"💾 Saved {build_file}")

def expand_inputs(args):
    urls = []
    for arg in args:
        if arg.endswith(".txt"):
            urls.extend(
                line.strip()
                for line in Path(arg).read_text().splitlines()
                if line.strip()
            )
        else:
            urls.append(arg)
    return urls

def main():
    if len(sys.argv) < 2:
        print("Usage: python ingest_spawningtool.py <url | file.txt> [...]")
        sys.exit(1)

    urls = expand_inputs(sys.argv[1:])

    for url in urls:
        try:
            ingest_build(url)
        except Exception as e:
            print(f"❌ {url}: {e}")

if __name__ == "__main__":
    main()
