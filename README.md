# sc2-waterfall
A simple web app with Starcraft 2 build orders and timings, made to sit next to
your game on a phone or tablet: https://kylermurphy.github.io/sc2-waterfall

## Add a build order
Copy the rows of a build (supply, time, action, note) from
[Spawning Tool](https://lotv.spawningtool.com/build/) into a text file and run:

```
python scripts/add_build.py --name "Reaper Expand" --matchup TvZ build.txt
```

It writes the file to `build-advisor/public/build-orders/` and updates
`index.json`. The race is worked out from the steps. Pass `--style` and `--url`
to record more, or `--replace` to update a build that is already there.

`scripts/ingest_spawningtool.py <url>` does the same from a Spawning Tool link.
It needs `pip install requests beautifulsoup4`.

If you edit or delete build files by hand, refresh the list with:

```
cd scripts && python -c "import build_format; build_format.rebuild_index()"
```

## Run and publish
```
cd build-advisor && npm install && npm run dev
```

Merging to `main` publishes the site through `.github/workflows/site.yml`.
