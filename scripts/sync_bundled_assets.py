#!/usr/bin/env python3
"""Sync offline mobile assets from ryan-knowledge-repository into app/src/main/assets/.

Copies:
  - site/mobile/  -> app/src/main/assets/site/mobile/  (30 JSON files)
  - site/vendor/  -> app/src/main/assets/site/vendor/  (24 KaTeX + Mermaid v10 files)
  - labs/         -> app/src/main/assets/labs/         (71 interactive HTML lab files)

100% Python 3 standard library only.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import shutil
import sys
from pathlib import Path

ANDROID_ROOT = Path(__file__).resolve().parent.parent
DEFAULT_ASSETS_DIR = ANDROID_ROOT / "app" / "src" / "main" / "assets"
IGNORE_NAMES = {".DS_Store", "Thumbs.db", "__pycache__"}


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as fh:
        for chunk in iter(lambda: fh.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def copy_clean_tree(src: Path, dst: Path) -> int:
    if not src.is_dir():
        raise FileNotFoundError(f"Required source directory not found: {src}")
    if dst.exists():
        shutil.rmtree(dst)
    dst.mkdir(parents=True, exist_ok=True)
    count = 0
    for item in sorted(src.rglob("*")):
        if not item.is_file():
            continue
        if any(part in IGNORE_NAMES for part in item.relative_to(src).parts):
            continue
        rel = item.relative_to(src)
        target = dst / rel
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(item, target)
        count += 1
    return count


def verify_manifest(assets_dir: Path) -> dict[str, int]:
    manifest_path = assets_dir / "site" / "mobile" / "manifest.json"
    if not manifest_path.is_file():
        raise FileNotFoundError(f"Missing manifest: {manifest_path}")
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    if manifest.get("schemaVersion") != 1:
        raise ValueError(f"Unsupported schemaVersion: {manifest.get('schemaVersion')}")
    files = manifest.get("files", {})
    for rel_key, meta in sorted(files.items()):
        source_path = meta.get("sourcePath")
        if source_path:
            local_path = assets_dir / source_path
        else:
            local_path = assets_dir / "site" / "mobile" / rel_key
        if not local_path.is_file():
            raise FileNotFoundError(f"Manifest entry missing on disk: {local_path}")
        actual_bytes = local_path.stat().st_size
        if actual_bytes != meta["bytes"]:
            raise ValueError(f"Byte mismatch for {rel_key}: {actual_bytes} != {meta['bytes']}")
        actual_sha = sha256_file(local_path)
        if actual_sha != meta["sha256"]:
            raise ValueError(f"SHA-256 mismatch for {rel_key}: {actual_sha} != {meta['sha256']}")
    return manifest.get("stats", {})


def main() -> int:
    parser = argparse.ArgumentParser(description="Sync offline bundles into Android assets/")
    parser.add_argument(
        "--source",
        type=Path,
        default=Path("/home/antigravity/ryan-knowledge-repository"),
        help="Path to ryan-knowledge-repository checkout",
    )
    parser.add_argument(
        "--assets",
        type=Path,
        default=DEFAULT_ASSETS_DIR,
        help="Target Android assets directory",
    )
    args = parser.parse_args()
    src_root = args.source.resolve()
    assets_dir = args.assets.resolve()

    mobile_count = copy_clean_tree(src_root / "site" / "mobile", assets_dir / "site" / "mobile")
    vendor_count = copy_clean_tree(src_root / "site" / "vendor", assets_dir / "site" / "vendor")
    labs_count = copy_clean_tree(src_root / "labs", assets_dir / "labs")

    stats = verify_manifest(assets_dir)
    print(
        f"Synced assets OK: site/mobile={mobile_count}, site/vendor={vendor_count}, labs={labs_count} "
        f"| manifest stats={stats}"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
