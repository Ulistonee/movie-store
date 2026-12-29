#!/usr/bin/env python3
"""Download clips from Pixabay and convert them for the trailer player.

Usage: python3 tools/fetch_clips.py tools/clip-queries.json

The queries file lists searches: [{"query": "city night", "tags": ["city", "night"], "count": 2}].
For each search the script takes the first unused videos that are long and large enough,
cuts CLIP_SECONDS from the middle, scales to 1280x720 H.264 (plus a VP9 .webm copy) without sound and adds them to
server/MovieStore.Api/wwwroot/clips/clips.json. Clips already in clips.json are kept and skipped.

The API key is read from media/.pixabay-key and never printed.
"""
import json
import subprocess
import sys
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "media" / "raw"
OUT = ROOT / "server" / "MovieStore.Api" / "wwwroot" / "clips"
MANIFEST = OUT / "clips.json"
KEY_FILE = ROOT / "media" / ".pixabay-key"
CLIP_SECONDS = 6
MIN_SOURCE_SECONDS = 8
UA = {"User-Agent": "clip-fetcher/1.0"}


def search(key: str, query: str) -> list[dict]:
    params = urllib.parse.urlencode(
        {"key": key, "q": query, "per_page": 50, "safesearch": "true", "video_type": "film"}
    )
    with urllib.request.urlopen(urllib.request.Request(f"https://pixabay.com/api/videos/?{params}", headers=UA)) as r:
        return json.load(r)["hits"]


def best_file(hit: dict) -> dict | None:
    """The smallest rendition that is still at least 1280 wide."""
    files = [v for v in hit["videos"].values() if v.get("url") and v.get("width", 0) >= 1280]
    return min(files, key=lambda v: v["width"]) if files else None


def download(url: str, dest: Path) -> None:
    if dest.exists():
        return
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA)) as r, open(dest, "wb") as f:
        f.write(r.read())


def convert(src: Path, dest: Path, source_seconds: float) -> None:
    start = max(0.0, (source_seconds - CLIP_SECONDS) / 2)
    subprocess.run(
        [
            "ffmpeg", "-y", "-loglevel", "error",
            "-ss", f"{start:.2f}", "-i", str(src), "-t", str(CLIP_SECONDS), "-an",
            "-vf", "scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720,fps=30",
            "-c:v", "libx264", "-preset", "slow", "-crf", "26", "-pix_fmt", "yuv420p",
            "-movflags", "+faststart", str(dest),
        ],
        check=True,
    )
    # VP9 copy for browsers without H.264 (Chromium builds without proprietary codecs).
    subprocess.run(
        [
            "ffmpeg", "-y", "-loglevel", "error", "-i", str(dest), "-an",
            "-c:v", "libvpx-vp9", "-b:v", "0", "-crf", "38", "-row-mt", "1",
            "-deadline", "good", "-cpu-used", "4", str(dest.with_suffix(".webm")),
        ],
        check=True,
    )


def probe_seconds(path: Path) -> float:
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)],
        check=True, capture_output=True, text=True,
    )
    return float(out.stdout.strip())


def main() -> None:
    queries = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
    key = KEY_FILE.read_text().strip()
    RAW.mkdir(parents=True, exist_ok=True)
    OUT.mkdir(parents=True, exist_ok=True)
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8")) if MANIFEST.exists() else []
    used = {c["source"] for c in manifest}
    numbers: dict[str, int] = {}
    for c in manifest:
        theme, _, n = c["id"].rpartition("-")
        numbers[theme] = max(numbers.get(theme, 0), int(n))

    for q in queries:
        theme = q["tags"][0]
        taken = 0
        for hit in search(key, q["query"]):
            if taken >= q.get("count", 1):
                break
            file = best_file(hit)
            if hit["pageURL"] in used or file is None or hit["duration"] < MIN_SOURCE_SECONDS:
                continue
            raw = RAW / f"pixabay-{hit['id']}.mp4"
            download(file["url"], raw)
            numbers[theme] = numbers.get(theme, 0) + 1
            clip_id = f"{theme}-{numbers[theme]:02d}"
            dest = OUT / f"{clip_id}.mp4"
            convert(raw, dest, probe_seconds(raw))
            manifest.append({
                "id": clip_id,
                "file": dest.name,
                "duration": round(probe_seconds(dest), 2),
                "tags": q["tags"],
                "source": hit["pageURL"],
            })
            used.add(hit["pageURL"])
            taken += 1
            print(f"{clip_id}: {q['query']} <- {hit['pageURL']} ({dest.stat().st_size // 1024} KB)")
        if taken < q.get("count", 1):
            print(f"! only {taken} clips for '{q['query']}'")

    manifest.sort(key=lambda c: c["id"])
    MANIFEST.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"{len(manifest)} clips in {MANIFEST.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
