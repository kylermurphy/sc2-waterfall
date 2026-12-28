import json
import tempfile
import unittest
from pathlib import Path

from build_format import (BUILD_DIR, make_build, parse_text, rebuild_index,
                          save_build, seconds)


class ParseTest(unittest.TestCase):
    def test_columns_and_notes(self):
        steps, skipped = parse_text(
            "Supply\tTime\tAction\n"
            "14\t  0:17\t  Supply Depot\t  Built it at your ramp\n"
            "\n"
            "19  1:27  Reaper, Orbital Command  Scout opponent, then resume\n"
            "0:43 16 Refinery\n"
            "35\t  3:30\t  Supply Depot x2\t  \n")
        self.assertEqual(skipped, ["Supply\tTime\tAction"])
        self.assertEqual(steps, [
            {"supply": 14, "time": "0:17", "action": "Supply Depot", "note": "Built it at your ramp"},
            {"supply": 19, "time": "1:27", "action": "Reaper, Orbital Command",
             "note": "Scout opponent, then resume"},
            {"supply": 16, "time": "0:43", "action": "Refinery"},
            {"supply": 35, "time": "3:30", "action": "Supply Depot x2"},
        ])

    def test_make_build_orders_steps_and_reads_title(self):
        steps, _ = parse_text("20\t1:00\tPylon\n19\t0:50\tGateway\n"
                              "21\t1:10\tAction\n22\t1:20\tAction\tMove out")
        build = make_build("4 Gate (PvT All-In)", steps)
        self.assertEqual((build["name"], build["race"], build["matchup"], build["style"]),
                         ("4 Gate", "Protoss", "PvT", "All-In"))
        self.assertEqual([s["action"] for s in build["steps"]], ["Gateway", "Pylon", "Move out"])

    def test_will_not_overwrite(self):
        build = make_build("Pool", parse_text("17 0:18 Spawning Pool")[0])
        with tempfile.TemporaryDirectory() as tmp:
            save_build("pool", build, Path(tmp))
            with self.assertRaises(FileExistsError):
                save_build("pool", build, Path(tmp))
            self.assertEqual(rebuild_index(Path(tmp))[0]["matchup"], "ZvX")


class SavedBuildsTest(unittest.TestCase):
    def test_files_are_valid_and_indexed(self):
        files = {p.stem: json.loads(p.read_text(encoding="utf-8")) for p in BUILD_DIR.glob("*.json")}
        index = files.pop("index")
        self.assertEqual({b["id"] for b in index}, set(files))
        for build_id, build in files.items():
            with self.subTest(build_id):
                self.assertIn(build["race"], ("Terran", "Zerg", "Protoss"))
                times = [seconds(s["time"]) for s in build["steps"]]
                self.assertEqual(times, sorted(times))
                for step in build["steps"]:
                    self.assertIsInstance(step["supply"], int)
                    self.assertTrue(step["action"])


if __name__ == "__main__":
    unittest.main()
