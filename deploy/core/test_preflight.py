import copy
import importlib.util
import json
from pathlib import Path
import unittest

ROOT = Path(__file__).parent
SPEC = importlib.util.spec_from_file_location("preflight", ROOT / "check-preflight.py")
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)


class PreflightTests(unittest.TestCase):
    def setUp(self):
        self.record = json.loads((ROOT / "release-evidence.json").read_text())

    def complete_synthetic(self):
        result = copy.deepcopy(self.record)
        result["gates"] = dict.fromkeys(MODULE.GATES, True)
        result["matrix_apt_key_independently_verified"] = True
        for component in result["components"]:
            component.update(artifact_version="fixture-1.0", sha256="ab" * 32, license_verified=True)
        return result

    def test_shipped_record_blocks_every_gate(self):
        errors = MODULE.check(self.record)
        self.assertEqual(sum(e.startswith("gate:") for e in errors), len(MODULE.GATES))
        self.assertTrue(any("SHA256" in e for e in errors))

    def test_only_complete_record_passes_structure(self):
        self.assertEqual(MODULE.check(self.complete_synthetic()), [])

    def test_schema_and_work_id_are_bound(self):
        for value in (True, "1", 2, None):
            record = self.complete_synthetic()
            record["schema_version"] = value
            self.assertTrue(MODULE.check(record))
        record = self.complete_synthetic()
        record["work_id"] = "different-work"
        self.assertTrue(MODULE.check(record))

    def test_each_missing_gate_and_truthy_value_blocks(self):
        for name in MODULE.GATES:
            for value in (False, None, "true", 1):
                record = self.complete_synthetic()
                record["gates"][name] = value
                self.assertTrue(MODULE.check(record), (name, value))
            record = self.complete_synthetic()
            del record["gates"][name]
            self.assertTrue(MODULE.check(record), name)

    def test_missing_duplicate_and_malformed_components_block(self):
        for components in ([], None, [{}], [None], self.record["components"] * 2):
            record = self.complete_synthetic()
            record["components"] = components
            self.assertTrue(MODULE.check(record))

    def test_placeholder_hash_and_bad_version_block(self):
        for digest in (None, "0" * 64, "g" * 64, "ab" * 31):
            record = self.complete_synthetic()
            record["components"][0]["sha256"] = digest
            self.assertTrue(MODULE.check(record))
        record = self.complete_synthetic()
        record["components"][0]["artifact_version"] = "latest; install"
        self.assertTrue(MODULE.check(record))


if __name__ == "__main__":
    unittest.main()
