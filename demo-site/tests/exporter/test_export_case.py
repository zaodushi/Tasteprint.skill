from __future__ import annotations

import copy
import importlib.util
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch


SCRIPT = Path(__file__).resolve().parents[2] / "scripts" / "export-case.py"
SPEC = importlib.util.spec_from_file_location("tasteprint_export_case", SCRIPT)
if SPEC is None or SPEC.loader is None:
    raise RuntimeError("Cannot load exporter")
exporter = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(exporter)


class ExportCaseTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.config = exporter.read_json(exporter.DEFAULT_CONFIG)
        cls.consent = exporter.read_json(exporter.DEFAULT_CONSENT)

    def setUp(self) -> None:
        self.source_directory = tempfile.TemporaryDirectory()
        self.source_root = Path(self.source_directory.name)
        self.repo_root_patch = patch.object(exporter, "REPO_ROOT", self.source_root)
        self.repo_root_patch.start()
        self._write_source_fixtures()

    def tearDown(self) -> None:
        self.repo_root_patch.stop()
        self.source_directory.cleanup()

    def _write_source_fixtures(self) -> None:
        json_fixtures = {
            "source-amazon-cart": {"records": [{"item_name": f"Fixture item {index}"} for index in range(13)]},
            "source-youtube-content": {"records": [{"title": f"Fixture video {index}"} for index in range(14)]},
            "source-youtube-follows": {"records": [{"name": f"Fixture channel {index}"} for index in range(14)]},
            "source-x-follows": {"records": [{"name": f"Fixture account {index}"} for index in range(13)]},
            "source-questionnaire": {
                "answers": {
                    question: {"labels": {"en": f"Fixture answer {question}"}}
                    for question in ("Q2", "Q3", "Q4", "Q6")
                }
            },
        }

        for source in self.config["sourceFiles"]:
            path = self.source_root / source["path"]
            path.parent.mkdir(parents=True, exist_ok=True)
            fixture = json_fixtures.get(source["id"])
            if fixture is not None:
                path.write_text(json.dumps(fixture), encoding="utf-8")
                continue

            selected_ends = [int(selector.split("-")[1]) for selector in source["selectors"]]
            line_count = max(selected_ends)
            path.write_text(
                "\n".join(f"Fixture line {line}" for line in range(1, line_count + 1)),
                encoding="utf-8",
            )

    def test_output_is_semantically_stable(self) -> None:
        first, _ = exporter.create_public_case(copy.deepcopy(self.config), self.consent, "production")
        second, _ = exporter.create_public_case(copy.deepcopy(self.config), self.consent, "production")
        first.pop("generatedAt")
        second.pop("generatedAt")
        self.assertEqual(first, second)
        self.assertEqual(first["integrity"]["contentHash"], second["integrity"]["contentHash"])

    def test_production_requires_explicit_consent(self) -> None:
        consent = {**self.consent, "reviewed": False, "publicDemoApproved": False}
        with self.assertRaisesRegex(exporter.ExportError, "requires reviewed public-demo consent"):
            exporter.create_public_case(copy.deepcopy(self.config), consent, "production")

    def test_unselected_source_fields_never_enter_output(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            source = root / "allowed.json"
            source.write_text(json.dumps({"approved": "visible", "password": "must-not-export"}), encoding="utf-8")
            config = copy.deepcopy(self.config)
            config["sourceFiles"] = [{
                "id": "fixture-source",
                "sourceType": "questionnaire",
                "path": "allowed.json",
                "sanitizedPath": "evidence/fixture.json",
                "capturedAt": "2026-07-05",
                "selectors": ["approved"],
            }]
            consent = {**self.consent, "approvedSourceIds": ["fixture-source"]}
            with patch.object(exporter, "REPO_ROOT", root):
                public_case, _ = exporter.create_public_case(config, consent, "production")
            self.assertNotIn("must-not-export", json.dumps(public_case))

    def test_privacy_scan_rejects_sensitive_values(self) -> None:
        config = copy.deepcopy(self.config)
        config["publicCase"]["disclosure"]["short"] = "Contact private@example.com"
        with self.assertRaisesRegex(exporter.ExportError, "email address"):
            exporter.create_public_case(config, self.consent, "production")

    def test_rejects_unsafe_amazon_urls(self) -> None:
        config = copy.deepcopy(self.config)
        config["publicCase"]["candidates"][0]["amazonUrl"] = "https://example.com/item"
        with self.assertRaisesRegex(exporter.ExportError, "Amazon URLs"):
            exporter.create_public_case(config, self.consent, "production")

    def test_rejects_unresolved_trace_edges(self) -> None:
        config = copy.deepcopy(self.config)
        config["publicCase"]["edges"][0]["toId"] = "missing-node"
        with self.assertRaisesRegex(exporter.ExportError, "Unresolved edge endpoint"):
            exporter.create_public_case(config, self.consent, "production")

    def test_rejects_an_unapproved_production_asset(self) -> None:
        config = copy.deepcopy(self.config)
        config["publicCase"]["assets"][0]["rightsStatus"] = "local-preview-only"
        with self.assertRaisesRegex(exporter.ExportError, "Unapproved production asset"):
            exporter.create_public_case(config, self.consent, "production")


if __name__ == "__main__":
    unittest.main()
