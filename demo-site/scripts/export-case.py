#!/usr/bin/env python3
"""Create the public Tasteprint case from an explicit, reviewable allow-list."""

from __future__ import annotations

import argparse
import copy
import hashlib
import json
import re
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any
from urllib.parse import urlparse


SITE_ROOT = Path(__file__).resolve().parents[1]
REPO_ROOT = SITE_ROOT.parent
DEFAULT_CONFIG = SITE_ROOT / "case-export" / "standing-desk-case.allowlist.json"
DEFAULT_CONSENT = SITE_ROOT / "case-export" / "public-consent.json"
DEFAULT_OUTPUT = SITE_ROOT / "src" / "data" / "generated" / "standing-desk-case.public.json"
DEFAULT_REPORT = SITE_ROOT / "src" / "data" / "generated" / "export-diagnostics.json"

ALLOWED_STATUSES = {
    "captured",
    "archived-output",
    "derived",
    "reconstructed-for-demo",
}
ALLOWED_SOURCE_TYPES = {
    "profile",
    "amazon",
    "youtube",
    "x",
    "questionnaire",
    "recommendation",
}
ALLOWED_PUBLIC_ASSET_RIGHTS = {
    "approved-for-public-demo",
    "not-required-interface-generated",
}
PROHIBITED_KEY_PARTS = {
    "password",
    "cookie",
    "access_token",
    "refresh_token",
    "session_token",
    "payment",
    "order_id",
    "phone_number",
    "postal_address",
}
PROHIBITED_VALUE_PATTERNS = [
    ("absolute macOS path", re.compile(r"/Users/[^/\s]+/")),
    ("absolute Windows path", re.compile(r"[A-Za-z]:\\\\Users\\\\")),
    ("email address", re.compile(r"\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b", re.I)),
    ("bearer token", re.compile(r"\bBearer\s+[A-Za-z0-9._~+/=-]{16,}", re.I)),
    ("AWS access key", re.compile(r"\bAKIA[0-9A-Z]{16}\b")),
    ("private runtime marker", re.compile(r"(?:\.openclaw|tump-lab)", re.I)),
]


class ExportError(RuntimeError):
    pass


def read_json(path: Path) -> dict[str, Any]:
    try:
        value = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        raise ExportError(f"Cannot read JSON: {path.name}: {exc}") from exc
    if not isinstance(value, dict):
        raise ExportError(f"Expected an object in {path.name}")
    return value


def sha256_bytes(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def canonical_json(value: Any) -> bytes:
    return json.dumps(
        value,
        ensure_ascii=False,
        sort_keys=True,
        separators=(",", ":"),
    ).encode("utf-8")


def resolve_json_selector(document: Any, selector: str) -> Any:
    current = document
    for segment in selector.split("."):
        match = re.fullmatch(r"([A-Za-z0-9_]+)(?:\[(\d+)\])?", segment)
        if not match:
            raise ExportError(f"Unsupported selector syntax: {selector}")
        key, index = match.groups()
        if not isinstance(current, dict) or key not in current:
            raise ExportError(f"Selector does not resolve: {selector}")
        current = current[key]
        if index is not None:
            if not isinstance(current, list) or int(index) >= len(current):
                raise ExportError(f"Selector index does not resolve: {selector}")
            current = current[int(index)]
    return current


def validate_selectors(path: Path, selectors: list[str]) -> None:
    if not selectors:
        raise ExportError(f"No allow-listed selectors for {path.name}")

    if path.suffix.lower() == ".json":
        document = read_json(path)
        for selector in selectors:
            value = resolve_json_selector(document, selector)
            if value in (None, "", [], {}):
                raise ExportError(f"Allow-listed selector is empty: {selector}")
        return

    lines = path.read_text(encoding="utf-8").splitlines()
    for selector in selectors:
        match = re.fullmatch(r"line:(\d+)-(\d+)", selector)
        if not match:
            raise ExportError(f"Markdown selectors must use line:start-end: {selector}")
        start, end = (int(value) for value in match.groups())
        if start < 1 or end < start or end > len(lines):
            raise ExportError(f"Line selector is outside {path.name}: {selector}")
        if not any(line.strip() for line in lines[start - 1 : end]):
            raise ExportError(f"Line selector contains no content: {selector}")


def validate_external_url(value: str, kind: str) -> None:
    parsed = urlparse(value)
    if parsed.scheme != "https" or parsed.username or parsed.password or parsed.query:
        raise ExportError(f"Unsafe {kind} URL")
    if kind == "Amazon" and parsed.hostname != "www.amazon.com":
        raise ExportError("Amazon URLs must use https://www.amazon.com/")
    if kind in {"repository", "video"} and parsed.hostname != "github.com":
        raise ExportError(f"{kind.title()} URL must use the approved github.com host")


def validate_local_media_path(value: str, extension_pattern: str, kind: str) -> None:
    media_path = Path(value)
    if (
        media_path.is_absolute()
        or ".." in media_path.parts
        or not re.fullmatch(extension_pattern, value)
    ):
        raise ExportError(f"Unsafe local {kind} path")


def walk_values(value: Any, path: str = "$") -> list[tuple[str, Any]]:
    values: list[tuple[str, Any]] = []
    if isinstance(value, dict):
        for key, child in value.items():
            lowered = key.lower()
            if any(part in lowered for part in PROHIBITED_KEY_PARTS):
                raise ExportError(f"Prohibited key in public artifact at {path}.{key}")
            values.extend(walk_values(child, f"{path}.{key}"))
    elif isinstance(value, list):
        for index, child in enumerate(value):
            values.extend(walk_values(child, f"{path}[{index}]"))
    else:
        values.append((path, value))
    return values


def privacy_scan(value: Any) -> None:
    for path, item in walk_values(value):
        if not isinstance(item, str):
            continue
        for label, pattern in PROHIBITED_VALUE_PATTERNS:
            if pattern.search(item):
                raise ExportError(f"Privacy scan detected {label} at {path}")


def require_unique_ids(records: list[dict[str, Any]], group: str) -> set[str]:
    ids: set[str] = set()
    for record in records:
        record_id = record.get("id")
        if not isinstance(record_id, str) or not re.fullmatch(r"[a-z0-9][a-z0-9-]*", record_id):
            raise ExportError(f"Invalid public ID in {group}")
        if record_id in ids:
            raise ExportError(f"Duplicate public ID in {group}: {record_id}")
        ids.add(record_id)
    return ids


def validate_public_case(case: dict[str, Any], production: bool = False) -> None:
    required_groups = ["sources", "evidence", "priors", "hypotheses", "candidates", "edges"]
    for group in required_groups:
        if not isinstance(case.get(group), list):
            raise ExportError(f"Public case is missing array: {group}")

    source_ids = {source["id"] for source in case["sources"]}
    if source_ids != {"amazon", "youtube", "x", "questionnaire"}:
        raise ExportError("Public case must contain the four approved source groups")

    evidence_ids = require_unique_ids(case["evidence"], "evidence")
    prior_ids = require_unique_ids(case["priors"], "priors")
    hypothesis_ids = require_unique_ids(case["hypotheses"], "hypotheses")
    candidate_ids = require_unique_ids(case["candidates"], "candidates")
    edge_ids = require_unique_ids(case["edges"], "edges")
    if len(edge_ids) != len(case["edges"]):
        raise ExportError("Duplicate edge IDs")

    node_ids = evidence_ids | prior_ids | hypothesis_ids | candidate_ids
    for edge in case["edges"]:
        if edge.get("fromId") not in node_ids or edge.get("toId") not in node_ids:
            raise ExportError(f"Unresolved edge endpoint: {edge.get('id')}")
        if edge.get("status") not in ALLOWED_STATUSES:
            raise ExportError(f"Invalid edge status: {edge.get('id')}")

    for group in ["evidence", "priors", "hypotheses", "candidates", "artifactLedger"]:
        for record in case.get(group, []):
            if record.get("status") not in ALLOWED_STATUSES:
                raise ExportError(f"Invalid artifact status in {group}: {record.get('id')}")

    candidates = case["candidates"]
    if len(candidates) != 5 or sorted(item.get("rank") for item in candidates) != [1, 2, 3, 4, 5]:
        raise ExportError("Archived candidates must contain ranks 1 through 5 exactly once")
    for candidate in candidates:
        validate_external_url(candidate["amazonUrl"], "Amazon")

    assets = case.get("assets", [])
    if not isinstance(assets, list):
        raise ExportError("Public assets must be an array")
    require_unique_ids(assets, "assets")
    for asset in assets:
        asset_path = Path(asset.get("path", ""))
        if asset_path.is_absolute() or ".." in asset_path.parts or not asset_path.name:
            raise ExportError(f"Unsafe public asset path: {asset.get('id')}")
        if production and asset.get("rightsStatus") not in ALLOWED_PUBLIC_ASSET_RIGHTS:
            raise ExportError(f"Unapproved production asset: {asset.get('id')}")
        public_asset = (SITE_ROOT / "public" / asset_path).resolve()
        if not public_asset.is_relative_to((SITE_ROOT / "public").resolve()) or not public_asset.is_file():
            raise ExportError(f"Public asset is unavailable: {asset.get('id')}")
        if sha256_bytes(public_asset.read_bytes()) != asset.get("checksum"):
            raise ExportError(f"Public asset checksum mismatch: {asset.get('id')}")

    resources = case.get("resources", {})
    validate_external_url(resources.get("repositoryUrl", ""), "repository")
    validate_local_media_path(resources.get("videoUrl", ""), r"media/[A-Za-z0-9._/-]+\.mp4", "video")
    validate_local_media_path(resources.get("videoPosterPath", ""), r"media/[A-Za-z0-9._/-]+\.(?:jpg|png|webp|avif)", "video poster")
    validate_local_media_path(resources.get("captionsPath", ""), r"media/[A-Za-z0-9._/-]+\.vtt", "captions")
    captions_file = (SITE_ROOT / "public" / resources.get("captionsPath", "")).resolve()
    if not captions_file.is_relative_to((SITE_ROOT / "public").resolve()) or not captions_file.is_file():
        raise ExportError("Caption resource is unavailable")
    asset_paths = {asset.get("path") for asset in assets}
    if resources.get("videoUrl") not in asset_paths or resources.get("videoPosterPath") not in asset_paths:
        raise ExportError("Video resources must reference approved public assets")


def create_public_case(
    config: dict[str, Any], consent: dict[str, Any], mode: str
) -> tuple[dict[str, Any], dict[str, Any]]:
    source_files = config.get("sourceFiles")
    if not isinstance(source_files, list) or not source_files:
        raise ExportError("The allow-list contains no source files")

    requested_ids = {source.get("id") for source in source_files}
    if None in requested_ids or len(requested_ids) != len(source_files):
        raise ExportError("Source allow-list IDs must be present and unique")

    if mode == "production":
        if not consent.get("reviewed") or not consent.get("publicDemoApproved"):
            raise ExportError(
                "Production export requires reviewed public-demo consent; use --mode preview for local work"
            )
        approved_ids = set(consent.get("approvedSourceIds", []))
        unapproved_ids = requested_ids - approved_ids
        if unapproved_ids:
            raise ExportError(f"Production export contains unapproved sources: {sorted(unapproved_ids)}")

    provenance: list[dict[str, Any]] = []
    included_files: list[dict[str, Any]] = []
    for source in source_files:
        if source.get("sourceType") not in ALLOWED_SOURCE_TYPES:
            raise ExportError(f"Invalid source type for {source.get('id')}")
        relative_path = Path(source.get("path", ""))
        if relative_path.is_absolute() or ".." in relative_path.parts:
            raise ExportError(f"Source path must stay inside the repository: {source.get('id')}")
        path = (REPO_ROOT / relative_path).resolve()
        if not path.is_relative_to(REPO_ROOT.resolve()) or not path.is_file():
            raise ExportError(f"Allow-listed source is unavailable: {source.get('id')}")
        selectors = source.get("selectors", [])
        validate_selectors(path, selectors)
        digest = sha256_bytes(path.read_bytes())
        provenance.append(
            {
                "id": source["id"],
                "sourceType": source["sourceType"],
                "sanitizedPath": source["sanitizedPath"],
                "capturedAt": source["capturedAt"],
                "selectors": selectors,
                "sourceFileHash": digest,
            }
        )
        included_files.append(
            {
                "id": source["id"],
                "sanitizedPath": source["sanitizedPath"],
                "selectorCount": len(selectors),
                "hashPrefix": digest[:12],
            }
        )

    case = copy.deepcopy(config.get("publicCase"))
    if not isinstance(case, dict):
        raise ExportError("Allow-list publicCase must be an object")

    case.update(
        {
            "schemaVersion": config["schemaVersion"],
            "caseId": config["caseId"],
            "participantLabel": config["participantLabel"],
            "stage": config["stage"],
            "capturedAt": config["capturedAt"],
            "generatedAt": datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z"),
            "publication": {
                "mode": mode,
                "consentStatus": (
                    "approved-public-demo"
                    if consent.get("reviewed") and consent.get("publicDemoApproved")
                    else "pending-public-web-consent"
                ),
                "scopeId": consent.get("scopeId", "unrecorded"),
                "reviewed": bool(consent.get("reviewed")),
            },
            "provenance": provenance,
        }
    )

    stable_payload = copy.deepcopy(case)
    stable_payload.pop("generatedAt", None)
    content_hash = sha256_bytes(canonical_json(stable_payload))
    case["integrity"] = {
        "algorithm": "sha256",
        "contentHash": content_hash,
        "exporterVersion": config["exporterVersion"],
    }

    validate_public_case(case, production=mode == "production")
    privacy_scan(case)

    diagnostics = {
        "ok": True,
        "mode": mode,
        "schemaVersion": config["schemaVersion"],
        "caseId": config["caseId"],
        "contentHash": content_hash,
        "includedSourceFiles": included_files,
        "includedCounts": {
            "evidence": len(case["evidence"]),
            "priors": len(case["priors"]),
            "hypotheses": len(case["hypotheses"]),
            "candidates": len(case["candidates"]),
            "edges": len(case["edges"]),
        },
        "redaction": {
            "scanPassed": True,
            "absolutePathsIncluded": 0,
            "privateRuntimeFilesIncluded": 0,
        },
        "warnings": [
            "Listing facts are historical and were not revalidated against current Amazon pages.",
            "Reconstructed trace edges are labeled in the public artifact.",
        ],
    }
    return case, diagnostics


def write_json(path: Path, value: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(
        json.dumps(value, ensure_ascii=False, indent=2, sort_keys=False) + "\n",
        encoding="utf-8",
    )


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--mode", choices=["preview", "production"], default="preview")
    parser.add_argument("--config", type=Path, default=DEFAULT_CONFIG)
    parser.add_argument("--consent", type=Path, default=DEFAULT_CONSENT)
    parser.add_argument("--output", type=Path, default=DEFAULT_OUTPUT)
    parser.add_argument("--report", type=Path, default=DEFAULT_REPORT)
    return parser.parse_args()


def main() -> int:
    args = parse_args()
    try:
        config = read_json(args.config)
        consent = read_json(args.consent)
        public_case, diagnostics = create_public_case(config, consent, args.mode)
        write_json(args.output, public_case)
        write_json(args.report, diagnostics)
    except ExportError as exc:
        print(f"Export failed: {exc}", file=sys.stderr)
        return 1

    print(
        f"Exported {diagnostics['caseId']} ({args.mode})\n"
        f"  evidence: {diagnostics['includedCounts']['evidence']}\n"
        f"  priors: {diagnostics['includedCounts']['priors']}\n"
        f"  candidates: {diagnostics['includedCounts']['candidates']}\n"
        f"  content hash: {diagnostics['contentHash']}"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
