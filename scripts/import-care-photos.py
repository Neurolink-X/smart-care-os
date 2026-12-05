#!/usr/bin/env python3
"""Import the original optimized photo ZIP into the repository, without network or dependencies."""
import hashlib
import json
import sys
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DEST = ROOT / "public" / "images" / "care"
PREFIX = "public/images/care/"
MANIFEST = ROOT / "assets" / "care-photo-manifest.json"

def main():
    if len(sys.argv) != 2:
        raise SystemExit("Usage: python3 scripts/import-care-photos.py /path/to/smart-care-optimized-images.zip")
    expected = json.loads(MANIFEST.read_text())
    payload = {}
    with zipfile.ZipFile(sys.argv[1]) as archive:
        names = archive.namelist()
        for filename, meta in expected.items():
            member = PREFIX + filename
            if names.count(member) != 1:
                raise SystemExit(f"Missing or duplicate asset: {member}")
            info = archive.getinfo(member)
            if info.file_size != meta["bytes"]:
                raise SystemExit(f"Unexpected image size: {filename}")
            with archive.open(info) as stream:
                content = stream.read(meta["bytes"] + 1)
            if len(content) != meta["bytes"] or hashlib.sha256(content).hexdigest() != meta["sha256"]:
                raise SystemExit(f"Image checksum mismatch: {filename}")
            if content[:4] != b"RIFF" or content[8:12] != b"WEBP":
                raise SystemExit(f"Invalid WebP: {filename}")
            path = DEST / filename
            if path.exists() and path.read_bytes() != content:
                raise SystemExit(f"Refusing to overwrite a different asset: {filename}")
            payload[filename] = content
    DEST.mkdir(parents=True, exist_ok=True)
    for filename, content in payload.items():
        path = DEST / filename
        if not path.exists():
            temp = path.with_suffix(".webp.importing")
            try:
                temp.write_bytes(content)
                temp.replace(path)
            finally:
                temp.unlink(missing_ok=True)
    print(f"Imported {len(payload)} verified WebP images ({sum(map(len, payload.values()))} bytes).")
    print("Run CARE_PHOTOS_REQUIRED=true npm test, then git add public/images/care/*.webp and commit the assets.")

if __name__ == "__main__":
    main()
